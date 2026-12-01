import { useMemo, useState } from 'react';
import type { TimelineDay, TimelineResponse } from '../api/types';
import { formatDay } from '../lib/dates';
import { plural } from '../lib/format';
import { snapshotCaption } from './caption';

interface Props {
  timeline: TimelineResponse;
  onOpenDay: (date: string) => void;
  styleSwitcher: React.ReactNode;
}

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const DAY_LABELS = [
  { row: 0, text: 'Mon' },
  { row: 2, text: 'Wed' },
  { row: 4, text: 'Fri' },
];

const CELL = 13;
const GAP = 3;
const STEP = CELL + GAP;
const LEFT = 32;
const TOP = 22;

function toIso(ms: number): string {
  return new Date(ms).toISOString().slice(0, 10);
}

/** Builds a Monday-aligned week grid covering up to one calendar year (or trailing 52 weeks). */
function buildGrid(year: number | 'recent', endIso: string, byDate: Map<string, TimelineDay>) {
  const endMs = year === 'recent' ? Date.parse(`${endIso}T00:00:00Z`) : Date.parse(`${year}-12-31T00:00:00Z`);
  const startRawMs =
    year === 'recent' ? endMs - 364 * 86_400_000 : Date.parse(`${year}-01-01T00:00:00Z`);
  // Align start back to Monday (UTC: Mon=0 .. Sun=6)
  const startDow = (new Date(startRawMs).getUTCDay() + 6) % 7;
  const gridStartMs = startRawMs - startDow * 86_400_000;
  // Align end forward to Sunday
  const endDow = (new Date(endMs).getUTCDay() + 6) % 7;
  const gridEndMs = endMs + (6 - endDow) * 86_400_000;

  const totalDays = Math.round((gridEndMs - gridStartMs) / 86_400_000) + 1;
  const weeks = Math.ceil(totalDays / 7);
  const cells: Array<{
    date: string;
    col: number;
    row: number;
    inRange: boolean;
    day?: TimelineDay;
  }> = [];
  const monthMarks: Array<{ col: number; label: string }> = [];
  let lastMonth = -1;
  let lastLabelCol = -4;

  for (let i = 0; i < totalDays; i++) {
    const ms = gridStartMs + i * 86_400_000;
    const d = new Date(ms);
    const col = Math.floor(i / 7);
    const row = i % 7;
    const iso = toIso(ms);
    const inRange = ms >= startRawMs && ms <= endMs;
    if (inRange && row === 0) {
      const m = d.getUTCMonth();
      if (m !== lastMonth) {
        if (col - lastLabelCol >= 3) {
          monthMarks.push({ col, label: MONTHS[m] });
          lastLabelCol = col;
        }
        lastMonth = m;
      }
    }
    cells.push({ date: iso, col, row, inRange, day: inRange ? byDate.get(iso) : undefined });
  }
  return { weeks, cells, monthMarks };
}

function levelOf(count: number, maxOrdinary: number): 1 | 2 | 3 {
  if (count <= 1 || maxOrdinary <= 1) return 1;
  if (count <= Math.max(2, Math.ceil(maxOrdinary * 0.45))) return 2;
  return 3;
}

/** Style 1 preview: GitHub / Apple Fitness-style daily activity calendar heatmap. */
export function G1CalendarHeatmap({ timeline, onOpenDay, styleSwitcher }: Props) {
  const { address, days, range, snapshot } = timeline;
  const byDate = useMemo(() => new Map(days.map((d) => [d.date, d])), [days]);
  const years = useMemo(() => {
    const set = new Set(days.map((d) => Number(d.date.slice(0, 4))));
    return [...set].sort((a, b) => b - a);
  }, [days]);
  const spanDays = Math.round((Date.parse(range.end) - Date.parse(range.start)) / 86_400_000);
  const showYearTabs = spanDays > 370 && years.length > 1;
  const [selectedYear, setSelectedYear] = useState<number | 'recent'>('recent');
  const activeYear: number | 'recent' = showYearTabs && selectedYear !== 'recent' && years.includes(selectedYear) ? selectedYear : 'recent';
  const [hovered, setHovered] = useState<{ date: string; day: TimelineDay; x: number; y: number } | null>(null);

  const maxOrdinary = useMemo(
    () => Math.max(1, ...days.filter((d) => d.flaggedCount === 0).map((d) => d.txCount)),
    [days],
  );
  const endIso = range.end.slice(0, 10);
  const grid = useMemo(() => buildGrid(activeYear, endIso, byDate), [activeYear, endIso, byDate]);
  const svgW = LEFT + grid.weeks * STEP + 8;
  const svgH = TOP + 7 * STEP + 6;

  return (
    <figure className="pchart">
      <header className="pchart-head">
        <h2 className="pchart-title">Transactions per day</h2>
        <p className="pchart-subtitle">Each square is one day. Darker squares are busier days; orange squares (▲) have an unusual transaction.</p>
      </header>
      {styleSwitcher}
      {showYearTabs ? (
        <div className="pchart-ranges chips" role="group" aria-label="Calendar year">
          <button type="button" className="chip" aria-pressed={activeYear === 'recent'} onClick={() => setSelectedYear('recent')}>
            Last 12 months
          </button>
          {years.map((y) => (
            <button key={y} type="button" className="chip" aria-pressed={activeYear === y} onClick={() => setSelectedYear(y)}>
              {y}
            </button>
          ))}
        </div>
      ) : null}

      <div className="g1-cal-wrap">
        <div className="g1-cal-scroll">
          <svg
            className="g1-cal-svg"
            viewBox={`0 0 ${svgW} ${svgH}`}
            width={svgW}
            height={svgH}
            role="img"
            aria-label={`Calendar heatmap of daily transactions (${days.length} active days)`}
          >
            {grid.monthMarks.map((m) => (
              <text key={`${m.col}-${m.label}`} x={LEFT + m.col * STEP} y={13} className="g1-cal-label">
                {m.label}
              </text>
            ))}
            {DAY_LABELS.map((d) => (
              <text key={d.text} x={0} y={TOP + d.row * STEP + 10} className="g1-cal-label">
                {d.text}
              </text>
            ))}
            {grid.cells.map((cell) => {
              if (!cell.inRange) return null;
              const x = LEFT + cell.col * STEP;
              const y = TOP + cell.row * STEP;
              const d = cell.day;
              const flagged = Boolean(d && d.flaggedCount > 0);
              const cls = !d
                ? 'g1-cal-cell is-empty'
                : flagged
                  ? 'g1-cal-cell is-flagged'
                  : `g1-cal-cell is-l${levelOf(d.txCount, maxOrdinary)}`;
              return (
                <g key={cell.date}>
                  <rect
                    x={x}
                    y={y}
                    width={CELL}
                    height={CELL}
                    rx={3}
                    ry={3}
                    className={cls}
                    tabIndex={d ? 0 : undefined}
                    role={d ? 'button' : undefined}
                    aria-label={
                      d
                        ? `${formatDay(d.date)}: ${plural(d.txCount, 'transaction')}, ${d.flaggedCount} unusual`
                        : undefined
                    }
                    onClick={d ? () => onOpenDay(d.date) : undefined}
                    onKeyDown={
                      d
                        ? (e) => {
                            if (e.key === 'Enter' || e.key === ' ') {
                              e.preventDefault();
                              onOpenDay(d.date);
                            }
                          }
                        : undefined
                    }
                    onMouseEnter={d ? () => setHovered({ date: d.date, day: d, x: x + CELL / 2, y }) : undefined}
                    onMouseLeave={d ? () => setHovered(null) : undefined}
                  />
                  {flagged ? (
                    <circle cx={x + CELL / 2} cy={y + CELL / 2} r={2} className="g1-cal-dot" pointerEvents="none" />
                  ) : null}
                </g>
              );
            })}
          </svg>
        </div>

        <div className="g1-cal-foot">
          <span className="g1-cal-status" aria-live="polite">
            {hovered
              ? `${formatDay(hovered.day.date)} · ${plural(hovered.day.txCount, 'transaction')}${hovered.day.flaggedCount > 0 ? `, ${hovered.day.flaggedCount} unusual` : ''} — click to open`
              : 'Select an active square to open that day.'}
          </span>
          <span className="g1-cal-legend" aria-hidden="true">
            <span>Less</span>
            <i className="g1-cal-swatch is-empty" />
            <i className="g1-cal-swatch is-l1" />
            <i className="g1-cal-swatch is-l2" />
            <i className="g1-cal-swatch is-l3" />
            <span>More</span>
            <span className="g1-cal-sep">·</span>
            <i className="g1-cal-swatch is-flagged" />
            <span>Unusual day</span>
          </span>
        </div>
      </div>

      <figcaption className="pchart-footnote">{snapshotCaption(snapshot, address)}</figcaption>
    </figure>
  );
}
