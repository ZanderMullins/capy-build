import { useStore } from '../lib/store'
import { ACCENTS, type Accent, type Theme } from '../lib/themes'
import { Icon } from '../components/Icon'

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

export function AppearanceView() {
  const themes = useStore((state) => state.themes)
  const settings = useStore((state) => state.settings)
  const setTheme = useStore((state) => state.setTheme)
  const setAccent = useStore((state) => state.setAccent)
  const updateSettings = useStore((state) => state.updateSettings)
  const installed = useStore((state) => state.installed)
  const toggle = useStore((state) => state.toggleAddon)
  const setView = useStore((state) => state.setView)

  const uiAddons = installed.filter((addon) => addon.manifest.kind === 'ui')
  const accent = ACCENTS.find((entry) => entry.id === settings.accentId) ?? ACCENTS[0]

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
          <span className="muted small">{themes.length} available</span>
        </div>
        <div className="theme-grid">
          {themes.map((theme) => (
            <button
              key={theme.id}
              type="button"
              className={`theme-card${theme.id === settings.themeId ? ' theme-on' : ''}`}
              onClick={() => void setTheme(theme.id)}
            >
              <ThemePreview theme={theme} accent={accent} />
              <span className="theme-name-row">
                <span className="theme-name">{theme.label}</span>
                {theme.id === settings.themeId ? <Icon name="check" size={14} /> : null}
              </span>
              <span className="muted small">{theme.base} · {theme.tokens['--bg']}</span>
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
              onClick={() => void setAccent(entry.id)}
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
              onClick={() => {
                document.documentElement.dataset.density = density
                void updateSettings({ density })
              }}
            >
              {density}
            </button>
          ))}
        </div>
      </div>

      <div className="panel">
        <div className="panel-head">
          <h2>UI add-ons</h2>
          <button className="ghost-button" type="button" onClick={() => setView('registry')}>
            Browse registry
          </button>
        </div>

        {uiAddons.length ? (
          <div className="addon-list">
            {uiAddons.map((addon) => (
              <div key={addon.slug} className="addon-row">
                <div>
                  <strong>{addon.manifest.name}</strong>
                  <span className="muted small block">
                    {[
                      addon.manifest.ui?.theme ? 'theme' : null,
                      addon.manifest.ui?.palettes?.length ? `${addon.manifest.ui.palettes.length} commands` : null,
                      addon.manifest.ui?.panels?.length ? `${addon.manifest.ui.panels.length} panels` : null,
                    ]
                      .filter(Boolean)
                      .join(' · ')}
                  </span>
                </div>
                <button
                  type="button"
                  className={`segment${addon.enabled ? ' segment-on' : ''}`}
                  onClick={() => void toggle(addon.slug, !addon.enabled)}
                >
                  {addon.enabled ? 'On' : 'Off'}
                </button>
              </div>
            ))}
          </div>
        ) : (
          <div className="list-note">
            No UI add-ons installed yet. The registry ships a{" "}
            <button className="link-button" type="button" onClick={() => setView('registry')}>
              theme and palette pack
            </button>{" "}
            to start from.
          </div>
        )}
      </div>
    </section>
  )
}
