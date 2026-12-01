import { useEffect, useState } from 'react';
import { useTheme } from '../hooks/useTheme';

// Plotly draws with colours it is given, not with CSS, so the chart reads the stylesheet's
// tokens (src/styles/base.css) and passes them on. Light and dark each redefine the tokens,
// so reading them again after a theme switch is all it takes to recolour a chart.

export interface ChartPalette {
  /** Text and the strongest ink. */
  text: string;
  /** Axis labels and other secondary ink. */
  axisInk: string;
  grid: string;
  axis: string;
  /** Ordinary marks (blue). */
  ordinary: string;
  /** Unusual marks (orange). Always paired with a shape or a word, never colour alone. */
  unusual: string;
  /** Marks that carry no verdict (grey). */
  neutral: string;
  /** Reference lines and bands. */
  reference: string;
  surface: string;
  surfaceRaised: string;
  borderStrong: string;
  fontFamily: string;
  /** True when the dark theme is active. */
  dark: boolean;
}

const TOKENS: Record<Exclude<keyof ChartPalette, 'dark'>, string> = {
  text: '--text',
  axisInk: '--axis-ink',
  grid: '--grid',
  axis: '--axis',
  ordinary: '--series-1',
  unusual: '--series-2',
  neutral: '--bar-neutral',
  reference: '--ref',
  surface: '--surface',
  surfaceRaised: '--surface-2',
  borderStrong: '--border-strong',
  fontFamily: '--font-sans',
};

/** Returns a translucent rgba() copy of a hex or rgb colour; falls back to the input for named test tokens. */
export function withAlpha(color: string, alpha: number): string {
  const c = color.trim();
  const hex = /^#([0-9a-f]{3}|[0-9a-f]{6})$/i.exec(c);
  if (hex) {
    const raw = hex[1].length === 3 ? hex[1].replace(/./g, (ch) => ch + ch) : hex[1];
    const n = Number.parseInt(raw, 16);
    return `rgba(${(n >> 16) & 255}, ${(n >> 8) & 255}, ${n & 255}, ${alpha})`;
  }
  const rgb = /^rgba?\(\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)/i.exec(c);
  if (rgb) return `rgba(${rgb[1]}, ${rgb[2]}, ${rgb[3]}, ${alpha})`;
  return color;
}

function isDarkTheme(): boolean {
  const attr = document.documentElement.dataset.theme;
  if (attr === 'dark') return true;
  if (attr === 'light') return false;
  return typeof window !== 'undefined' && window.matchMedia?.('(prefers-color-scheme: dark)').matches === true;
}

/** Reads the chart colours from the page's CSS tokens for the theme in force, as a palette Plotly can use. */
export function readPalette(): ChartPalette {
  const style = getComputedStyle(document.documentElement);
  const read = (token: string) => style.getPropertyValue(token).trim();
  const colors = Object.fromEntries(Object.entries(TOKENS).map(([key, token]) => [key, read(token)]));
  return { ...colors, dark: isDarkTheme() } as unknown as ChartPalette;
}

/**
 * The palette for the theme in force. It is read in an effect, after useTheme has written
 * data-theme on <html>, so a switch is never one step behind.
 */
export function useChartPalette(): ChartPalette {
  const { theme } = useTheme();
  const [palette, setPalette] = useState(readPalette);
  useEffect(() => setPalette(readPalette()), [theme]);
  return palette;
}
