import { useStore } from '../lib/store'
import { Icon } from '../components/Icon'

export function AppearanceView() {
  const themes = useStore((state) => state.themes)
  const activeTheme = useStore((state) => state.settings.themeId)
  const setTheme = useStore((state) => state.setTheme)
  const settings = useStore((state) => state.settings)
  const updateSettings = useStore((state) => state.updateSettings)
  const installed = useStore((state) => state.installed)
  const toggle = useStore((state) => state.toggleAddon)
  const setView = useStore((state) => state.setView)

  const uiAddons = installed.filter((addon) => addon.manifest.kind === 'ui')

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
              className={`theme-card${theme.id === activeTheme ? ' theme-on' : ''}`}
              onClick={() => void setTheme(theme.id)}
            >
              <span
                className="theme-swatch"
                style={{
                  background: theme.tokens['--bg'],
                  borderColor: theme.tokens['--border'],
                }}
              >
                <i style={{ background: theme.tokens['--accent'] }} />
                <i style={{ background: theme.tokens['--accent-2'] }} />
                <i style={{ background: theme.tokens['--text'] }} />
              </span>
              <span className="theme-name">{theme.label}</span>
              <span className="muted small">{theme.base}</span>
              {theme.id === activeTheme ? <Icon name="check" size={14} /> : null}
            </button>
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
