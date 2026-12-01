import { useCallback, useMemo, useState } from 'react';
import type { Data } from 'plotly.js';
import type { TimelineDay, TimelineResponse } from '../api/types';
import { addDays, dayCount, dayKey, formatDay } from '../lib/dates';
import { plural } from '../lib/format';
import { paths } from '../lib/router';
import { snapshotCaption } from './caption';
import type { Figure, FigureContext } from './chartFigure';
import type { ChartTable } from './chartTable';
import { withAlpha } from './chartTheme';
import { G1CalendarHeatmap } from './G1CalendarHeatmap';
import { PlotlyChart, type KeyboardStops } from './PlotlyChart';

// G1, daily activity (plan section 9): one bar per day with transactions, on a continuous date
// axis, so quiet stretches show as gaps. A day with an unusual transaction is orange AND has a
// triangle above it, so the highlight never depends on colour alone. It answers FR-02: when was
// this address active, and on which days did something unusual happen?

export type G1Style = 'calendar' | 'area' | 'split' | 'minimal';

const G1_STYLES: Array<{ id: G1Style; label: string }> = [
  { id: 'calendar', label: '1 · Calendar' },
  { id: 'area', label: '2 · Area' },
  { id: 'split', label: '3 · Split strip' },
  { id: 'minimal', label: '4 · Minimal bars' },
];

const STYLE_KEY = 'explorer:g1-style-preview';

function readInitialStyle(): G1Style {
  try {
    const saved = window.sessionStorage.getItem(STYLE_KEY);
    if (saved === 'calendar' || saved === 'area' || saved === 'split' || saved === 'minimal') return saved;
  } catch {
    // Ignore unavailable storage.
  }
  return 'minimal';
}

const DAY_MS = 86_400_000;
const BAR_WIDTH_MS = 0.8 * DAY_MS;
/** A history shorter than this many days is padded, so a few days do not become a few giant bars. */
const MIN_AXIS_DAYS = 21;
/** On a phone the chart opens on this many days; the range slider shows the rest. */
const PHONE_WINDOW_DAYS = 183;
const TRIANGLE = '▲';
/** The periods the range buttons zoom to, counted back from the end of the axis. */
const PERIODS = [
  { label: '1 month', months: 1 },
  { label: '3 months', months: 3 },
  { label: '6 months', months: 6 },
  { label: '1 year', months: 12 },
];

interface Props {
  timeline: TimelineResponse;
  onOpenDay: (date: string) => void;
  /**
   * The count the y axis is drawn to. The replay passes the busiest day of the whole history, so the bars grow
   * against one scale as days arrive (as G2 draws a part of the rows against the axis of all of them).
   */
  countMax?: number;
}

/** A whole-number tick step for counts up to `max`: 1, 2, 5, 10, 20, 50 … with at most about five steps. */
export function countStep(max: number): number {
  for (let scale = 1; ; scale *= 10) {
    for (const step of [1, 2, 5]) if (max / (step * scale) <= 5) return step * scale;
  }
}

/** A position on the date axis, as the text Plotly reads: 'YYYY-MM-DD HH:MM:SS' in UTC. */
const axisTime = (day: string, offsetMs = 0) => new Date(Date.parse(`${day}T00:00:00Z`) + offsetMs).toISOString().slice(0, 19).replace('T', ' ');

type Group = 'ordinary' | 'unusual';

const groupOf = (day: TimelineDay): Group => (day.flaggedCount > 0 ? 'unusual' : 'ordinary');

const hoverText = (day: TimelineDay) =>
  `${formatDay(day.date)} (UTC)<br>${plural(day.txCount, 'transaction')}, ` +
  `${day.flaggedCount > 0 ? `${day.flaggedCount} unusual` : 'none unusual'}<br>Select to open this day`;

/** The axis time `months` months before `time`, in the same text form. */
function monthsBefore(time: string, months: number): string {
  const date = new Date(`${time.replace(' ', 'T')}Z`);
  date.setUTCMonth(date.getUTCMonth() - months);
  return date.toISOString().slice(0, 19).replace('T', ' ');
}

/** Everything about the data that does not depend on the theme or the size. */
function buildModel({ days, range }: Pick<TimelineResponse, 'days' | 'range'>, countMax?: number) {
  // The padded span of the axis. E5 gives the range as the first and last transaction time.
  const [first, last] = [dayKey(range.start), dayKey(range.end)];
  const pad = Math.max(0, Math.ceil((MIN_AXIS_DAYS - dayCount(first, last)) / 2));
  const start = addDays(first, -pad);
  const end = addDays(last, pad);

  // One bar trace per kind of day; a kind with no days has no trace, so no empty legend entry.
  const kinds: Group[] = (['ordinary', 'unusual'] as const).filter((g) => days.some((d) => groupOf(d) === g));
  const byKind = new Map(kinds.map((kind) => [kind, days.filter((d) => groupOf(d) === kind)]));

  // The keyboard visits days with activity oldest first, each a point of its trace.
  const placed = { ordinary: 0, unusual: 0 };
  const stops: KeyboardStops['points'] = days.map((day) => {
    const kind = groupOf(day);
    return {
      curve: kinds.indexOf(kind),
      point: placed[kind]++,
      label: `${formatDay(day.date)}: ${plural(day.txCount, 'transaction')}, ${day.flaggedCount} unusual.`,
    };
  });
  // A period longer than the history stops at its start, as Plotly's own buttons did.
  const fullRange: [string, string] = [axisTime(start, -DAY_MS / 2), axisTime(end, DAY_MS / 2)];
  const rangeButtons = [
    ...PERIODS.map(({ label, months }) => ({ label, range: [monthsBefore(fullRange[1], months) < fullRange[0] ? fullRange[0] : monthsBefore(fullRange[1], months), fullRange[1]] as [string, string] })),
    { label: 'All', range: fullRange },
  ];
  const maxCount = Math.max(1, countMax ?? 0, ...days.map((d) => d.txCount));
  return { start, end, kinds, byKind, stops, fullRange, rangeButtons, maxCount };
}

type Model = ReturnType<typeof buildModel>;

/** Buckets daily counts into Monday-aligned weeks for the smooth area view (Style 2). */
function buildWeeklyBuckets(days: TimelineDay[], start: string, end: string) {
  const byWeek = new Map<string, { week: string; txCount: number; activeDays: number; flaggedCount: number }>();
  const mondayOf = (iso: string) => {
    const ms = Date.parse(`${iso}T00:00:00Z`);
    const dow = (new Date(ms).getUTCDay() + 6) % 7;
    return new Date(ms - dow * DAY_MS).toISOString().slice(0, 10);
  };
  const firstMon = Date.parse(`${mondayOf(start)}T00:00:00Z`);
  const lastMon = Date.parse(`${mondayOf(end)}T00:00:00Z`);
  for (let ms = firstMon; ms <= lastMon; ms += 7 * DAY_MS) {
    const week = new Date(ms).toISOString().slice(0, 10);
    byWeek.set(week, { week, txCount: 0, activeDays: 0, flaggedCount: 0 });
  }
  for (const d of days) {
    const w = mondayOf(d.date);
    const b = byWeek.get(w) ?? { week: w, txCount: 0, activeDays: 0, flaggedCount: 0 };
    b.txCount += d.txCount;
    b.activeDays += 1;
    b.flaggedCount += d.flaggedCount;
    byWeek.set(w, b);
  }
  return [...byWeek.values()].sort((a, b) => a.week.localeCompare(b.week));
}

function buildMinimalFigure(model: Model, { palette, compact }: FigureContext): Figure {
  // Style 4: Ultra-minimalist daily bars — quiet muted grey for ordinary days so only orange unusual days carry colour.
  const styles: Record<Group, { name: string; color: string }> = {
    ordinary: { name: 'No unusual transaction', color: withAlpha(palette.neutral, palette.dark ? 0.44 : 0.48) },
    unusual: { name: `Has an unusual transaction ${TRIANGLE}`, color: palette.unusual },
  };
  const data = model.kinds.map((kind): Data => {
    const days = model.byKind.get(kind)!;
    return {
      type: 'bar',
      name: styles[kind].name,
      x: days.map((d) => d.date),
      y: days.map((d) => d.txCount),
      width: days.map(() => BAR_WIDTH_MS),
      customdata: days.map((d) => d.date),
      marker: {
        color: styles[kind].color,
        cornerradius: 3,
        ...(kind === 'unusual' ? { line: { color: palette.unusual, width: 1.4 } } : { line: { width: 0 } }),
      },
      hovertext: days.map(hoverText),
      hoverinfo: 'text',
      legendgroup: kind,
    } as unknown as Data;
  });

  const flagged = model.byKind.get('unusual');
  if (flagged) {
    data.push({
      type: 'scatter',
      mode: 'markers',
      x: flagged.map((d) => d.date),
      y: flagged.map((d) => d.txCount + model.maxCount * 0.07),
      marker: { symbol: 'triangle-up', size: 9, color: palette.unusual, line: { color: palette.surface, width: 1.5 } },
      hoverinfo: 'skip',
      legendgroup: 'unusual',
      showlegend: false,
    });
  }

  const { fullRange } = model;
  const opening: [string, string] =
    compact && dayCount(model.start, model.end) > PHONE_WINDOW_DAYS ? [axisTime(addDays(model.end, 1 - PHONE_WINDOW_DAYS), -DAY_MS / 2), fullRange[1]] : fullRange;
  return {
    data,
    layout: {
      hovermode: 'x',
      bargap: 0,
      margin: { t: compact ? 64 : 44, r: 16, b: 44 },
      legend: { x: 0, xanchor: 'left', y: 1.03 },
      xaxis: {
        type: 'date',
        range: opening,
        title: { text: 'Date (UTC)', standoff: 14 },
        hoverformat: '%-d %b %Y',
        rangeslider: { visible: true, range: fullRange, thickness: 0.08, bgcolor: palette.surfaceRaised, bordercolor: palette.grid, borderwidth: 1 },
      },
      yaxis: {
        title: { text: 'Transactions per day' },
        range: [0, model.maxCount * 1.18],
        autorange: false,
        tickmode: 'linear',
        tick0: 0,
        dtick: countStep(model.maxCount),
        tickformat: ',d',
        fixedrange: true,
      },
    },
  };
}

function buildAreaFigure(days: TimelineDay[], model: Model, { palette, compact }: FigureContext): Figure {
  // Style 2: Serene weekly activity area curve with discrete clickable orange markers on unusual days.
  const weeks = buildWeeklyBuckets(days, model.start, model.end);
  const weekByDate = new Map(weeks.map((w) => [w.week, w.txCount]));
  const mondayOf = (iso: string) => {
    const ms = Date.parse(`${iso}T00:00:00Z`);
    const dow = (new Date(ms).getUTCDay() + 6) % 7;
    return new Date(ms - dow * DAY_MS).toISOString().slice(0, 10);
  };
  const maxWeek = Math.max(1, ...weeks.map((w) => w.txCount));
  const data: Data[] = [
    {
      type: 'scatter',
      mode: 'lines',
      name: 'Weekly transactions',
      x: weeks.map((w) => w.week),
      y: weeks.map((w) => w.txCount),
      line: { color: withAlpha(palette.ordinary, palette.dark ? 0.78 : 0.72), width: 2, shape: 'spline', smoothing: 0.45 },
      fill: 'tozeroy',
      fillcolor: withAlpha(palette.ordinary, palette.dark ? 0.14 : 0.1),
      hovertext: weeks.map(
        (w) =>
          `Week of ${formatDay(w.week)}<br>${plural(w.txCount, 'transaction')} across ${plural(w.activeDays, 'active day')}` +
          `${w.flaggedCount > 0 ? `<br>${w.flaggedCount} unusual` : ''}`,
      ),
      hoverinfo: 'text',
    },
  ];
  const flagged = model.byKind.get('unusual');
  if (flagged) {
    data.push({
      type: 'scatter',
      mode: 'markers',
      name: 'Unusual day',
      x: flagged.map((d) => d.date),
      y: flagged.map((d) => weekByDate.get(mondayOf(d.date)) ?? d.txCount),
      customdata: flagged.map((d) => d.date),
      marker: { symbol: 'triangle-up', size: 11, color: palette.unusual, line: { color: palette.surface, width: 1.8 } },
      hovertext: flagged.map(hoverText),
      hoverinfo: 'text',
    });
  }
  const { fullRange } = model;
  const opening: [string, string] =
    compact && dayCount(model.start, model.end) > PHONE_WINDOW_DAYS ? [axisTime(addDays(model.end, 1 - PHONE_WINDOW_DAYS), -DAY_MS / 2), fullRange[1]] : fullRange;
  return {
    data,
    layout: {
      hovermode: 'closest',
      margin: { t: compact ? 64 : 44, r: 16, b: 44 },
      legend: { x: 0, xanchor: 'left', y: 1.03 },
      xaxis: { type: 'date', range: opening, title: { text: 'Date (UTC)', standoff: 14 }, hoverformat: '%-d %b %Y' },
      yaxis: {
        title: { text: 'Transactions per week' },
        range: [0, maxWeek * 1.18],
        autorange: false,
        tickmode: 'linear',
        tick0: 0,
        dtick: countStep(maxWeek),
        tickformat: ',d',
        fixedrange: true,
      },
    },
  };
}

function buildSplitFigure(days: TimelineDay[], model: Model, { palette, compact }: FigureContext): Figure {
  // Style 3: Two-track split — quiet slate daily activity above, dedicated orange "Unusual days" event rail below.
  const data: Data[] = [
    {
      type: 'bar',
      name: 'Daily transactions',
      x: days.map((d) => d.date),
      y: days.map((d) => d.txCount),
      width: days.map(() => BAR_WIDTH_MS),
      customdata: days.map((d) => d.date),
      marker: { color: withAlpha(palette.neutral, palette.dark ? 0.44 : 0.46), cornerradius: 2, line: { width: 0 } },
      hovertext: days.map(hoverText),
      hoverinfo: 'text',
      yaxis: 'y',
    } as unknown as Data,
  ];
  const flagged = model.byKind.get('unusual');
  if (flagged) {
    data.push({
      type: 'scatter',
      mode: 'markers',
      name: 'Unusual day',
      x: flagged.map((d) => d.date),
      y: flagged.map(() => 0.5),
      customdata: flagged.map((d) => d.date),
      marker: { symbol: 'triangle-up', size: 11, color: palette.unusual, line: { color: palette.surface, width: 1.5 } },
      hovertext: flagged.map(hoverText),
      hoverinfo: 'text',
      yaxis: 'y2',
    });
  }
  const { fullRange } = model;
  const opening: [string, string] =
    compact && dayCount(model.start, model.end) > PHONE_WINDOW_DAYS ? [axisTime(addDays(model.end, 1 - PHONE_WINDOW_DAYS), -DAY_MS / 2), fullRange[1]] : fullRange;
  return {
    data,
    layout: {
      hovermode: 'closest',
      bargap: 0,
      margin: { t: compact ? 64 : 44, r: 16, b: 44 },
      legend: { x: 0, xanchor: 'left', y: 1.03 },
      xaxis: { type: 'date', range: opening, title: { text: 'Date (UTC)', standoff: 14 }, hoverformat: '%-d %b %Y', anchor: 'y2' },
      yaxis: {
        domain: [0.28, 1],
        title: { text: 'Tx / day' },
        range: [0, model.maxCount * 1.14],
        autorange: false,
        tickmode: 'linear',
        tick0: 0,
        dtick: countStep(model.maxCount),
        tickformat: ',d',
        fixedrange: true,
      },
      yaxis2: {
        anchor: 'x',
        domain: [0, 0.16],
        range: [0, 1],
        tickvals: [0.5],
        ticktext: ['Unusual'],
        tickfont: { color: palette.unusual, size: compact ? 11 : 12 },
        showgrid: false,
        showline: false,
        zeroline: false,
        fixedrange: true,
      },
      shapes: [
        {
          type: 'line',
          xref: 'paper',
          yref: 'y2',
          x0: 0,
          x1: 1,
          y0: 0.5,
          y1: 0.5,
          layer: 'below',
          line: { color: palette.grid, width: 2 },
        },
      ],
    },
  };
}

function buildFigure(style: G1Style, days: TimelineDay[], model: Model, context: FigureContext): Figure {
  if (style === 'area') return buildAreaFigure(days, model, context);
  if (style === 'split') return buildSplitFigure(days, model, context);
  return buildMinimalFigure(model, context);
}

/** Chart G1: one bar per active day on a continuous date axis, with unusual days marked; shown on the address overview and in the replay. */
export function G1DailyActivity({ timeline, onOpenDay, countMax }: Props) {
  const { address, days, range, snapshot } = timeline;
  const isReplay = countMax !== undefined;
  const [style, setStyle] = useState<G1Style>(() => (isReplay ? 'minimal' : readInitialStyle()));
  const activeStyle: G1Style = isReplay ? 'minimal' : style;
  const pickStyle = (next: G1Style) => {
    setStyle(next);
    try {
      window.sessionStorage.setItem(STYLE_KEY, next);
    } catch {
      // Ignore unavailable storage.
    }
  };
  const model = useMemo(() => buildModel({ days, range }, countMax), [days, range, countMax]);
  const figure = useCallback((context: FigureContext) => buildFigure(activeStyle, days, model, context), [activeStyle, days, model]);

  const styleSwitcher =
    !isReplay && days.length > 0 ? (
      <div className="g1-style-bar">
        <span className="g1-style-label">View style</span>
        <div className="chips" role="group" aria-label="Chart style preview">
          {G1_STYLES.map((opt) => (
            <button key={opt.id} type="button" className="chip" aria-pressed={activeStyle === opt.id} onClick={() => pickStyle(opt.id)}>
              {opt.label}
            </button>
          ))}
        </div>
      </div>
    ) : null;

  const table = useMemo<ChartTable>(
    () => ({
      columns: [{ label: 'Date (UTC)' }, { label: 'Transactions', numeric: true }, { label: 'Unusual', numeric: true }],
      rows: days.map((d) => [
        { text: formatDay(d.date), href: paths.day(address, d.date, snapshot.method.id) },
        { text: String(d.txCount) },
        { text: d.flaggedCount > 0 ? String(d.flaggedCount) : '—' },
      ]),
    }),
    [days, address, snapshot.method.id],
  );

  const keyboard = useMemo<KeyboardStops>(
    () => ({
      points: model.stops,
      onOpen: (index) => onOpenDay(days[index].date),
      instructions: 'Use the left and right arrow keys to move between days with activity and Enter to open a day.',
    }),
    [model, days, onOpenDay],
  );

  const flaggedDays = days.filter((d) => d.flaggedCount > 0).length;
  const tableLine = `${plural(days.length, 'day')} with activity, ${flaggedDays} with unusual transactions, ${formatDay(dayKey(range.start))} – ${formatDay(dayKey(range.end))}.`;
  const summary = `Bar chart of transactions per day from ${formatDay(dayKey(range.start))} to ${formatDay(dayKey(range.end))}: ${plural(days.length, 'day')} with activity, ${plural(flaggedDays, 'day')} with unusual transactions.`;

  if (activeStyle === 'calendar' && days.length > 0) {
    return <G1CalendarHeatmap timeline={timeline} onOpenDay={onOpenDay} styleSwitcher={styleSwitcher} />;
  }

  const subtitleByStyle: Record<G1Style, string> = {
    calendar: `Orange squares (${TRIANGLE}) are days with an unusual transaction.`,
    minimal: `Orange bars (${TRIANGLE}) are days with an unusual transaction.`,
    area: `Weekly transaction pace, with orange triangles (${TRIANGLE}) marking unusual days.`,
    split: `Quiet daily activity above, with a dedicated strip for unusual days (${TRIANGLE}) below.`,
  };

  return (
    <PlotlyChart
      key={activeStyle}
      fileName={['daily-activity', address, snapshot.snapshotDate]}
      // The replay (the one caller with countMax) redraws up to 20 times a second: no transitions there.
      animated={!isReplay && activeStyle !== 'split'}
      title="Transactions per day"
      headingLevel={2}
      subtitle={subtitleByStyle[activeStyle]}
      lead={styleSwitcher}
      footnote={snapshotCaption(snapshot, address)}
      summary={summary}
      tableLine={tableLine}
      hint={activeStyle === 'area' ? 'Select an orange triangle to open that unusual day.' : 'Select a bar to open that day.'}
      guide={
        <>
          <p>Each bar is one day with activity, so a gap is a quiet stretch. A day with an unusual transaction is orange with a triangle above it.</p>
          <p>Drag across the chart, or use the period buttons, to zoom; double-click to reset.</p>
          <p>With a keyboard, focus the chart, use the left and right arrow keys to move between days and Enter to open one.</p>
        </>
      }
      figure={figure}
      table={table}
      revision={`${address}|${activeStyle}`}
      height={activeStyle === 'minimal' ? 430 : 390}
      onPointClick={(click) => {
        if (typeof click.customdata === 'string') onOpenDay(click.customdata);
      }}
      keyboard={activeStyle === 'minimal' ? keyboard : undefined}
      rangeButtons={model.rangeButtons}
      empty={
        days.length === 0
          ? {
              title: 'No activity to chart',
              body: 'This address has no transactions in the snapshot, so there is nothing to draw.',
              action: (
                <a className="btn btn-secondary" href={paths.select()}>
                  Choose another address
                </a>
              ),
            }
          : undefined
      }
    />
  );
}
