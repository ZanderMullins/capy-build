export interface Theme {
  id: string
  label: string
  base: 'dark' | 'light'
  hint: string
  tokens: Record<string, string>
}

const graphite: Record<string, string> = {
  '--bg': '#0b0c0f',
  '--bg-sunken': '#08090b',
  '--surface': '#101216',
  '--surface-2': '#15181d',
  '--surface-3': '#1b1f25',
  '--line': '#1f242b',
  '--line-strong': '#2b313a',
  '--text': '#e8eaef',
  '--dim': '#a2a9b6',
  '--faint': '#6d7583',
  '--accent': '#6b8afd',
  '--accent-hover': '#7f9bff',
  '--accent-soft': 'rgba(107,138,253,0.12)',
  '--accent-line': 'rgba(107,138,253,0.4)',
  '--code-bg': '#0d0f13',
}

const slate: Record<string, string> = {
  ...graphite,
  '--bg': '#0d1015',
  '--bg-sunken': '#0a0d11',
  '--surface': '#12161c',
  '--surface-2': '#181d24',
  '--surface-3': '#1f252e',
  '--line': '#232a33',
  '--line-strong': '#313944',
  '--text': '#e6eaf0',
  '--dim': '#9aa4b2',
  '--faint': '#69737f',
  '--accent': '#5aa9e6',
  '--accent-hover': '#74b8ee',
  '--accent-soft': 'rgba(90,169,230,0.13)',
  '--accent-line': 'rgba(90,169,230,0.42)',
}

const daylight: Record<string, string> = {
  '--bg': '#fafafb',
  '--bg-sunken': '#f3f4f6',
  '--surface': '#ffffff',
  '--surface-2': '#f7f8fa',
  '--surface-3': '#eef0f4',
  '--line': '#e4e7ec',
  '--line-strong': '#cfd4dc',
  '--text': '#15181d',
  '--dim': '#565e6b',
  '--faint': '#8a929f',
  '--accent': '#3f5bd9',
  '--accent-hover': '#344fc4',
  '--accent-soft': 'rgba(63,91,217,0.09)',
  '--accent-line': 'rgba(63,91,217,0.35)',
  '--code-bg': '#f5f6f8',
  '--good': '#1a7f37',
  '--warn': '#9a6700',
  '--bad': '#c73a33',
}

export const THEMES: Theme[] = [
  { id: 'graphite', label: 'Graphite', base: 'dark', hint: 'Neutral dark, the default', tokens: graphite },
  { id: 'slate', label: 'Slate', base: 'dark', hint: 'Cool dark with a blue accent', tokens: slate },
  { id: 'daylight', label: 'Daylight', base: 'light', hint: 'Light surface for bright rooms', tokens: daylight },
]

export function applyTheme(themeId: string, _accentId?: string): void {
  const theme = THEMES.find((entry) => entry.id === themeId) ?? THEMES[0]
  const root = document.documentElement
  root.dataset.theme = theme.id
  root.dataset.base = theme.base
  for (const [key, value] of Object.entries(theme.tokens)) root.style.setProperty(key, value)
  root.style.setProperty('--accent-fg', '#ffffff')
}
