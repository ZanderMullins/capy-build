export interface Theme {
  id: string
  label: string
  base: 'dark' | 'light'
  tokens: Record<string, string>
}

const dark: Record<string, string> = {
  '--bg': '#07090f',
  '--bg-deep': '#04060a',
  '--panel': '#0d1119',
  '--panel-2': '#121724',
  '--panel-3': '#1a2130',
  '--border': '#1c2333',
  '--border-strong': '#2a3448',
  '--text': '#eaeefb',
  '--muted': '#8b95ad',
  '--faint': '#5b6478',
  '--accent': '#7c8cff',
  '--accent-2': '#4ad4b0',
  '--accent-soft': 'rgba(124,140,255,0.15)',
  '--good': '#49d08a',
  '--warn': '#f0b45a',
  '--bad': '#f2647a',
  '--code-bg': '#0a0d14',
}

export const THEMES: Theme[] = [
  { id: 'midnight', label: 'Midnight', base: 'dark', tokens: dark },
  {
    id: 'terminal',
    label: 'Terminal',
    base: 'dark',
    tokens: {
      ...dark,
      '--bg': '#050806',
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
      '--accent-soft': 'rgba(75,224,138,0.14)',
    },
  },
  {
    id: 'ember',
    label: 'Ember',
    base: 'dark',
    tokens: {
      ...dark,
      '--bg': '#0f0b09',
      '--panel': '#171210',
      '--panel-2': '#201816',
      '--panel-3': '#2b201d',
      '--border': '#332420',
      '--border-strong': '#4a3329',
      '--text': '#f7ece4',
      '--muted': '#a89085',
      '--faint': '#6d5a52',
      '--accent': '#ff9d5c',
      '--accent-2': '#ffd166',
      '--accent-soft': 'rgba(255,157,92,0.14)',
    },
  },
  {
    id: 'daylight',
    label: 'Daylight',
    base: 'light',
    tokens: {
      '--bg': '#f5f6fb',
      '--bg-deep': '#eceff7',
      '--panel': '#ffffff',
      '--panel-2': '#f2f4fa',
      '--panel-3': '#e7eaf4',
      '--border': '#dde1ee',
      '--border-strong': '#c2c8db',
      '--text': '#111624',
      '--muted': '#5c6478',
      '--faint': '#8b93a7',
      '--accent': '#4353ff',
      '--accent-2': '#0f9d78',
      '--accent-soft': 'rgba(67,83,255,0.1)',
      '--good': '#12885f',
      '--warn': '#b26a00',
      '--bad': '#c0314b',
      '--code-bg': '#f4f6fb',
    },
  },
]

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

export function hexToRgba(hex: string, alpha: number): string {
  const clean = hex.replace('#', '')
  const full = clean.length === 3 ? clean.split('').map((c) => c + c).join('') : clean
  const value = Number.parseInt(full, 16)
  return `rgba(${(value >> 16) & 255}, ${(value >> 8) & 255}, ${value & 255}, ${alpha})`
}

export function applyTheme(themeId: string, accentId: string): void {
  const theme = THEMES.find((entry) => entry.id === themeId) ?? THEMES[0]
  const accent = ACCENTS.find((entry) => entry.id === accentId) ?? ACCENTS[0]
  const root = document.documentElement
  root.dataset.theme = theme.id
  root.dataset.base = theme.base
  for (const [key, value] of Object.entries(theme.tokens)) root.style.setProperty(key, value)
  root.style.setProperty('--accent', accent.primary)
  root.style.setProperty('--accent-2', accent.secondary)
  root.style.setProperty('--accent-soft', hexToRgba(accent.primary, 0.16))
  root.style.setProperty('--accent-glow', hexToRgba(accent.primary, 0.38))
}
