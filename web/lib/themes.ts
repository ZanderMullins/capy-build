export interface Theme {
  id: string
  label: string
  base: 'dark' | 'light'
  hint: string
  accent: string
  accentHover: string
  accentText: string
}

const graphite: Theme = {
  id: 'graphite',
  label: 'Graphite',
  base: 'dark',
  hint: 'Neutral dark, the default',
  accent: '#5871ef',
  accentHover: '#6b81f5',
  accentText: '#8494ff',
}

const slate: Theme = {
  id: 'slate',
  label: 'Slate',
  base: 'dark',
  hint: 'Cool dark with a blue accent',
  accent: '#3f8ade',
  accentHover: '#5b9eea',
  accentText: '#84b6f2',
}

const daylight: Theme = {
  id: 'daylight',
  label: 'Daylight',
  base: 'light',
  hint: 'Light surface for bright rooms',
  accent: '#3f5bd9',
  accentHover: '#344fc4',
  accentText: '#3348bd',
}

export const THEMES: Theme[] = [graphite, slate, daylight]

export function applyTheme(themeId: string, _accentId?: string): void {
  const theme = THEMES.find((entry) => entry.id === themeId) ?? THEMES[0]
  const root = document.documentElement
  root.dataset.theme = theme.id
  root.dataset.base = theme.base
  root.style.setProperty('--app-accent', theme.accent)
  root.style.setProperty('--app-accent-hover', theme.accentHover)
  root.style.setProperty('--app-accent-text', theme.accentText)
  root.style.setProperty('--app-accent-soft', `color-mix(in srgb, ${theme.accent} 14%, transparent)`)
  root.style.setProperty('--accent-fg', '#ffffff')
}
