import {
  DEFAULT_COLOR_THEME_ID,
  resolveColorTheme,
} from '../data/themes/palettes.js'

const CHART_CSS_KEYS = [
  'chart-axis',
  'chart-grid',
  'chart-cursor-line',
  'chart-active-bar-stroke',
  'chart-active-dot-ring',
  'chart-pie-active-stroke',
  'chart-income',
  'chart-expense',
  'chart-savings',
  'chart-investment',
  'chart-cat-1',
  'chart-cat-2',
  'chart-cat-3',
  'chart-cat-4',
  'chart-cat-5',
  'chart-cat-6',
]

/**
 * Applies a color theme's tokens onto <html> as --kl-* / --chart-* CSS variables.
 * @param {string | null | undefined} themeId
 */
export function applyColorTheme(themeId) {
  const theme = resolveColorTheme(themeId)
  const root = document.documentElement
  root.dataset.colorTheme = theme.id
  // Native controls (selects, date pickers, scrollbars) follow the theme too.
  root.style.colorScheme = theme.mode ?? 'light'

  // Some themes leave optional chart colours out; drop the previous theme's.
  for (const key of CHART_CSS_KEYS) root.style.removeProperty(`--${key}`)

  for (const [key, value] of Object.entries(theme.colors)) {
    if (CHART_CSS_KEYS.includes(key)) {
      root.style.setProperty(`--${key}`, value)
    } else {
      root.style.setProperty(`--kl-${key}`, value)
    }
  }
}

export function resetColorTheme() {
  applyColorTheme(DEFAULT_COLOR_THEME_ID)
}
