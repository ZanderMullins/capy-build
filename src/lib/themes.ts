export interface Theme {
  id: string
  label: string
  base: 'dark' | 'light'
  tokens: Record<string, string>
}

const dark: Record<string, string> = {
  '--bg': '#0b0d12',
  '--bg-deep': '#07080c',
  '--panel': '#12151d',
  '--panel-2': '#191d28',
  '--panel-3': '#222735',
  '--border': '#252b3a',
  '--border-strong': '#33405a',
  '--text': '#e8ecf6',
  '--muted': '#8e97ad',
  '--faint': '#5d6579',
  '--accent': '#7c8cff',
  '--accent-2': '#4ad4b0',
  '--accent-soft': 'rgba(124, 140, 255, 0.14)',
  '--good': '#49d08a',
  '--warn': '#f0b45a',
  '--bad': '#f2647a',
  '--code-bg': '#0d1017',
  '--shadow': '0 24px 60px rgba(0, 0, 0, 0.45)',
}

export const BUILTIN_THEMES: Theme[] = [
  { id: 'midnight', label: 'Midnight', base: 'dark', tokens: dark },
  {
    id: 'terminal',
    label: 'Terminal',
    base: 'dark',
    tokens: {
      ...dark,
      '--bg': '#050806',
      '--bg-deep': '#030503',
      '--panel': '#0a120c',
      '--panel-2': '#0f1a12',
      '--panel-3': '#16251a',
      '--border': '#1d3323',
      '--border-strong': '#2c4d35',
      '--text': '#d8ffe4',
      '--muted': '#7fae8c',
      '--faint': '#4e7357',
      '--accent': '#4be08a',
      '--accent-2': '#8be9fd',
      '--accent-soft': 'rgba(75, 224, 138, 0.14)',
    },
  },
  {
    id: 'ember',
    label: 'Ember',
    base: 'dark',
    tokens: {
      ...dark,
      '--bg': '#100c0a',
      '--bg-deep': '#0b0806',
      '--panel': '#181210',
      '--panel-2': '#211816',
      '--panel-3': '#2c201d',
      '--border': '#332420',
      '--border-strong': '#4a3329',
      '--text': '#f7ece4',
      '--muted': '#a89085',
      '--faint': '#6d5a52',
      '--accent': '#ff9d5c',
      '--accent-2': '#ffd166',
      '--accent-soft': 'rgba(255, 157, 92, 0.14)',
    },
  },
  {
    id: 'daylight',
    label: 'Daylight',
    base: 'light',
    tokens: {
      '--bg': '#f6f7fb',
      '--bg-deep': '#eceef6',
      '--panel': '#ffffff',
      '--panel-2': '#f2f4fa',
      '--panel-3': '#e7eaf4',
      '--border': '#dde1ee',
      '--border-strong': '#c2c8db',
      '--text': '#141822',
      '--muted': '#5c6478',
      '--faint': '#8b93a7',
      '--accent': '#4353ff',
      '--accent-2': '#0f9d78',
      '--accent-soft': 'rgba(67, 83, 255, 0.1)',
      '--good': '#12885f',
      '--warn': '#b26a00',
      '--bad': '#c0314b',
      '--code-bg': '#f4f6fb',
      '--shadow': '0 24px 60px rgba(20, 24, 34, 0.12)',
    },
  },
]

export function resolveThemes(extra: Theme[] = []): Theme[] {
  const byId = new Map(BUILTIN_THEMES.map((theme) => [theme.id, theme]))
  for (const theme of extra) byId.set(theme.id, theme)
  return [...byId.values()]
}

export interface Accent {
  id: string
  label: string
  primary: string
  secondary: string
}

export const ACCENTS: Accent[] = [
  { id: 'aurora', label: 'Aurora', primary: '#7c8cff', secondary: '#4ad4b0' },
  { id: 'plasma', label: 'Plasma', primary: '#ff6ec7', secondary: '#7c5cff' },
  { id: 'solar', label: 'Solar', primary: '#ffb454', secondary: '#ff5d73' },
  { id: 'cyan', label: 'Cyan', primary: '#22d3ee', secondary: '#6366f1' },
  { id: 'lime', label: 'Lime', primary: '#a3e635', secondary: '#22c55e' },
  { id: 'ice', label: 'Ice', primary: '#e2e8f0', secondary: '#94a3b8' },
]

export function resolveAccent(id: string | undefined): Accent {
  return ACCENTS.find((accent) => accent.id === id) ?? ACCENTS[0]
}

export function applyTheme(theme: Theme | undefined, accentId?: string): void {
  const target = theme ?? BUILTIN_THEMES[0]
  const accent = resolveAccent(accentId)
  const root = document.documentElement
  root.dataset.theme = target.id
  root.dataset.base = target.base
  for (const [key, value] of Object.entries(target.tokens)) {
    root.style.setProperty(key.startsWith('--') ? key : `--${key}`, value)
  }
  root.style.setProperty('--accent', accent.primary)
  root.style.setProperty('--accent-2', accent.secondary)
  root.style.setProperty('--accent-soft', hexToRgba(accent.primary, 0.16))
  root.style.setProperty('--accent-glow', hexToRgba(accent.primary, 0.35))
}

export function hexToRgba(hex: string, alpha: number): string {
  const clean = hex.replace('#', '')
  const full = clean.length === 3 ? clean.split('').map((c) => c + c).join('') : clean
  const value = Number.parseInt(full, 16)
  const r = (value >> 16) & 255
  const g = (value >> 8) & 255
  const b = value & 255
  return `rgba(${r}, ${g}, ${b}, ${alpha})`
}
