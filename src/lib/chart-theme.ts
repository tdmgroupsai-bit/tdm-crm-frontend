/**
 * Chart colors. Brand and status hues are fixed hex (they read on light and
 * dark alike); grid, axis, cursor and tooltip use the theme variables from
 * index.css so they follow light/dark mode.
 */
export const CHART = {
  brand: {
    200: '#a1ebe3',
    300: '#61dbd1',
    400: '#1dbcb5',
    500: '#009b96',
    600: '#007b78',
    700: '#006361',
    900: '#003333',
  },
  spark: '#d9eb83',
  sparkDeep: '#b8db4e',
  grid: 'var(--color-slate-200)',
  axis: 'var(--color-slate-400)',
  cursor: 'var(--color-brand-50)',
  muted: 'var(--color-slate-400)',
  surface: 'var(--color-surface)',
} as const

export const LEAD_STATUS_HEX: Record<string, string> = {
  NEW: '#1dbcb5',
  ASSIGNED: '#f5b544',
  IN_PROGRESS: '#7c83f2',
  CONVERTED: '#22c55e',
  LOST: '#f2617a',
}

/** Categorical series for sources and other many-valued breakdowns, teal-led. */
export const SERIES_HEX = ['#009b96', '#1dbcb5', '#61dbd1', '#b8db4e', '#7c83f2', '#f5b544', '#f2617a', '#8fa5a4']

export const tooltipStyle = {
  borderRadius: 12,
  border: '1px solid var(--color-slate-200)',
  boxShadow: '0 12px 32px -12px rgb(0 51 51 / 0.25)',
  background: 'var(--color-surface)',
  color: 'var(--color-slate-900)',
  fontSize: 12,
  padding: '8px 12px',
} as const
