import { useCallback, useMemo } from 'react';
import type { Data } from 'plotly.js';
import type { Interval, MethodDescription, PlantedPattern } from '../api/types';
import { formatInterval } from '../lib/format';
import type { Figure, FigureContext } from './chartFigure';
import type { ChartTable } from './chartTable';
import { withAlpha, type ChartPalette } from './chartTheme';
import { PlotlyChart } from './PlotlyChart';

// G6, planted-test recall (plan section 9): for each method, the share of planted test transactions
// it flagged, one bar for each planted pattern with its 95% interval as an error bar, and a diamond
// for the mean over the three patterns with its own interval. Every figure is E11's. It answers: how
// often does each method catch each planted pattern? It does not say how often a flag on a real
// address is right, and its caption says so.

export const PATTERNS: Array<{ id: PlantedPattern; label: string }> = [
  { id: 'spike', label: 'Spike' },
  { id: 'burst', label: 'Burst' },
  { id: 'dormant', label: 'Dormant' },
];

/** A method's name over two lines where it is long, so nine groups fit side by side. */
const wrapped = (name: string) => name.replace(/ /g, '<br>');

/** Each pattern has a subtle texture as well as a tone, so the bars differ without colour and without moiré buzz. */
function style(pattern: PlantedPattern, palette: ChartPalette): Partial<Data> {
  if (pattern === 'spike') {
    return {
      marker: {
        color: palette.ordinary,
        cornerradius: 3,
        pattern: { shape: '' },
      },
    } as Partial<Data>;
  }
  if (pattern === 'burst') {
    return {
      marker: {
        color: withAlpha(palette.ordinary, palette.dark ? 0.26 : 0.16),
        cornerradius: 3,
        pattern: {
          shape: '/',
          fgcolor: withAlpha(palette.ordinary, palette.dark ? 0.85 : 0.72),
          bgcolor: withAlpha(palette.ordinary, palette.dark ? 0.22 : 0.14),
          solidity: 0.25,
          size: 7,
        },
      },
    } as Partial<Data>;
  }
  return {
    marker: {
      color: withAlpha(palette.neutral, palette.dark ? 0.34 : 0.24),
      cornerradius: 3,
      pattern: {
        shape: '.',
        fgcolor: withAlpha(palette.neutral, palette.dark ? 0.92 : 0.85),
        bgcolor: withAlpha(palette.neutral, palette.dark ? 0.24 : 0.18),
        solidity: 0.38,
        size: 6,
      },
    },
  } as Partial<Data>;
}

const errors = (intervals: Interval[], { color, thickness = 1.1, width = 2 }: { color: string; thickness?: number; width?: number }) => ({
  type: 'data' as const,
  symmetric: false,
  array: intervals.map((i) => i.ciHigh - i.value),
  arrayminus: intervals.map((i) => i.value - i.ciLow),
  color,
  thickness,
  width,
});

function buildFigure(methods: MethodDescription[], names: string[], { palette, compact }: FigureContext): Figure {
  const x = names.map((n) => (compact ? n : wrapped(n)));
  const barErrorColor = withAlpha(palette.axisInk, palette.dark ? 0.62 : 0.52);
  const bars = PATTERNS.map(({ id, label }): Data => {
    const intervals = methods.map((m) => m.evaluation.recallByPattern[id]);
    return {
      type: 'bar',
      name: label,
      x,
      y: intervals.map((i) => i.value),
      error_y: errors(intervals, { color: barErrorColor, thickness: 1.1, width: 2 }),
      ...style(id, palette),
      hovertext: methods.map((m, i) => `${names[i]}<br>${label}: ${formatInterval(m.evaluation.recallByPattern[id])}`),
      hoverinfo: 'text',
    } as Data;
  });
  const means = methods.map((m) => m.evaluation.meanRecall);
  // Highlight the overall mean in the accent orange with a crisp halo so its CI never blurs into the middle bar's whisker.
  const mean = {
    type: 'scatter',
    mode: 'markers',
    name: 'Mean of the three',
    x,
    y: means.map((i) => i.value),
    error_y: errors(means, { color: palette.unusual, thickness: 2, width: 4.5 }),
    marker: { symbol: 'diamond', size: 10, color: palette.unusual, line: { width: 2, color: palette.surface } },
    hovertext: methods.map((m, i) => `${names[i]}<br>Mean of the three: ${formatInterval(m.evaluation.meanRecall)}`),
    hoverinfo: 'text',
  } as Data;

  return {
    data: [...bars, mean],
    layout: {
      barmode: 'group',
      bargap: 0.28,
      bargroupgap: 0.12,
      hovermode: 'closest',
      margin: { t: compact ? 72 : 44, r: 16, b: compact ? 84 : 52 },
      legend: { x: 0, xanchor: 'left', y: 1.04, orientation: 'h' },
      xaxis: { type: 'category', title: { text: 'Model', standoff: 14 }, tickangle: compact ? -60 : 0, showgrid: false, fixedrange: true },
      yaxis: { title: { text: 'Share caught (%)' }, range: [0, 1.04], tickformat: '.0%', fixedrange: true },
    },
  };
}

/** Chart G6: the share of planted test transactions each method flagged, per pattern with its 95% interval; shown on the models and limits screen. */
export function G6PlantedRecall({ methods }: { methods: MethodDescription[] }) {
  const names = useMemo(() => methods.map((m) => m.name), [methods]);
  const figure = useCallback((context: FigureContext) => buildFigure(methods, names, context), [methods, names]);

  const table = useMemo<ChartTable>(
    () => ({
      columns: [{ label: 'Model' }, { label: 'All patterns' }, ...PATTERNS.map((p) => ({ label: p.label }))],
      rows: methods.map((m) => [{ text: m.name }, { text: formatInterval(m.evaluation.meanRecall) }, ...PATTERNS.map((p) => ({ text: formatInterval(m.evaluation.recallByPattern[p.id]) }))]),
    }),
    [methods],
  );

  const best = methods.reduce((a, b) => (b.evaluation.meanRecall.value > a.evaluation.meanRecall.value ? b : a));
  return (
    <PlotlyChart
      fileName={['planted-recall']}
      title="How often each model catches a test pattern"
      headingLevel={2}
      subtitle="Tested on simulated unusual transactions, not real activity."
      footnote="Bars show the 95% range."
      summary={`Grouped bar chart of the share of simulated unusual test transactions caught by each of ${methods.length} models, for a spike, a burst and a dormant address waking up. The highest mean over the three patterns is ${best.name}, at ${formatInterval(best.evaluation.meanRecall)}.`}
      tableLine="Share caught in tests, per model and pattern."
      hint="Select a legend entry to hide a pattern."
      figure={figure}
      table={table}
      zoomable={false}
      height={420}
    />
  );
}
