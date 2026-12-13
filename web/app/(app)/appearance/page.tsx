'use client'

import { ACCENTS, THEMES, type Accent, type Theme } from '@/lib/themes'
import { useApp } from '@/lib/store'
import { Icon } from '@/components/Icon'

function ThemePreview({ theme, accent }: { theme: Theme; accent: Accent }) {
  const style = {
    '--bg': theme.tokens['--bg'],
    '--panel': theme.tokens['--panel'],
    '--panel-3': theme.tokens['--panel-3'],
    '--border': theme.tokens['--border'],
    '--text': theme.tokens['--text'],
    '--accent': accent.primary,
    '--accent-2': accent.secondary,
  } as React.CSSProperties

  return (
    <div className="theme-preview" style={style} aria-hidden="true">
      <div className="theme-preview-rail">
        <span className="tp-chip" />
        <span className="tp-chip-3" />
        <span className="tp-chip-2" />
      </div>
      <div className="theme-preview-body">
        <div className="tp-line tp-line-accent" style={{ width: '58%' }} />
        <div className="tp-line" style={{ width: '86%' }} />
        <div className="tp-line" style={{ width: '72%' }} />
        <div className="tp-line" style={{ width: '40%' }} />
      </div>
    </div>
  )
}

export default function AppearancePage() {
  const settings = useApp((state) => state.settings)
  const setTheme = useApp((state) => state.setTheme)
  const setAccent = useApp((state) => state.setAccent)
  const updateSettings = useApp((state) => state.updateSettings)
  const registry = useApp((state) => state.registry)
  const installed = useApp((state) => state.installed)
  const accent = ACCENTS.find((entry) => entry.id === settings.accentId) ?? ACCENTS[0]
  const uiAddons = registry.filter((entry) => entry.kind === 'ui')

  return (
    <section className="page">
      <header className="page-head">
        <div>
          <h1>Appearance</h1>
          <p className="muted">Themes ship as data, and UI add-ons add palettes, panels, and skins without running code.</p>
        </div>
      </header>

      <div className="panel">
        <div className="panel-head">
          <h2>Theme</h2>
          <span className="muted small">{THEMES.length} available</span>
        </div>
        <div className="theme-grid">
          {THEMES.map((theme) => (
            <button
              key={theme.id}
              type="button"
              className={`theme-card${theme.id === settings.themeId ? ' theme-on' : ''}`}
              onClick={() => setTheme(theme.id)}
            >
              <ThemePreview theme={theme} accent={accent} />
              <span className="theme-name-row">
                <span className="theme-name">{theme.label}</span>
                {theme.id === settings.themeId ? <Icon name="check" size={14} /> : null}
              </span>
              <span className="muted small">
                {theme.base} · {theme.tokens['--bg']}
              </span>
            </button>
          ))}
        </div>
      </div>

      <div className="panel">
        <div className="panel-head">
          <h2>Accent</h2>
          <span className="muted small">{accent.label}</span>
        </div>
        <div className="accent-row">
          {ACCENTS.map((entry) => (
            <button
              key={entry.id}
              type="button"
              title={entry.label}
              className={`accent-swatch${entry.id === accent.id ? ' accent-on' : ''}`}
              style={{ background: `linear-gradient(140deg, ${entry.primary}, ${entry.secondary})` }}
              onClick={() => setAccent(entry.id)}
            />
          ))}
        </div>
      </div>

      <div className="panel">
        <div className="panel-head">
          <h2>Density</h2>
        </div>
        <div className="segmented">
          {(['comfortable', 'compact'] as const).map((density) => (
            <button
              key={density}
              type="button"
              className={`segment${settings.density === density ? ' segment-on' : ''}`}
              onClick={() => updateSettings({ density })}
            >
              {density}
            </button>
          ))}
        </div>
      </div>

      <div className="panel">
        <div className="panel-head">
          <h2>UI add-ons</h2>
          <span className="muted small">{installed.length} installed</span>
        </div>
        <div className="addon-list">
          {uiAddons.map((addon) => (
            <div key={addon.name} className="addon-row">
              <div>
                <strong>{addon.name}</strong>
                <span className="muted small block">
                  {[addon.ui?.theme ? 'theme' : null, addon.ui?.palettes?.length ? `${addon.ui.palettes.length} commands` : null]
                    .filter(Boolean)
                    .join(' · ')}
                </span>
              </div>
              <span className={`segment${installed.includes(addon.name) ? ' segment-on' : ''}`}>
                {installed.includes(addon.name) ? 'On' : 'Off'}
              </span>
            </div>
          ))}
          {!uiAddons.length ? <div className="list-note">No UI add-ons in the registry.</div> : null}
        </div>
      </div>
    </section>
  )
}
