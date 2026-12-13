'use client'

import { useApp } from '@/lib/store'
import { Page, PageHead } from '@/components/ui'
import { Icon } from '@/components/Icon'
import { THEMES } from '@/lib/themes'

export default function AppearancePage() {
  const settings = useApp((state) => state.settings)
  const setTheme = useApp((state) => state.setTheme)

  return (
    <Page>
      <PageHead title="Appearance" sub="One neutral ground, one accent. Themes change the ground, not the layout." />

      <div className="cards">
        {THEMES.map((theme) => (
          <button
            key={theme.id}
            type="button"
            className="card"
            aria-pressed={settings.themeId === theme.id}
            style={{
              textAlign: 'left',
              cursor: 'pointer',
              borderColor: settings.themeId === theme.id ? 'var(--accent)' : undefined,
            }}
            onClick={() => setTheme(theme.id)}
          >
            <div className="row-between">
              <strong>{theme.label}</strong>
              <span className="chip">{theme.base}</span>
            </div>
            <span className="faint tiny">{theme.hint}</span>
            <span
              aria-hidden="true"
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(4, 1fr)',
                gap: 4,
                marginTop: 4,
              }}
            >
              {['--bg', '--surface-2', '--line-strong', '--accent'].map((token) => (
                <span
                  key={token}
                  style={{
                    height: 22,
                    borderRadius: 4,
                    background:
                      token === '--accent' ? theme.accent : `var(${token})`,
                    border: '1px solid var(--line)',
                  }}
                />
              ))}
            </span>
            {settings.themeId === theme.id ? (
              <span className="chip chip-accent" style={{ alignSelf: 'flex-start' }}>
                <Icon name="check" size={11} />
                Active
              </span>
            ) : null}
          </button>
        ))}
      </div>

      <p className="faint tiny" style={{ marginTop: 16 }}>
        Density is fixed at the application default: 13.5px chrome, 15px transcript, an 8px rhythm. Reduced motion is
        respected automatically when your system asks for it.
      </p>
    </Page>
  )
}
