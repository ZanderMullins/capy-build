'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { useApp } from '@/lib/store'
import type { MachineSize } from '@/lib/types'
import { Icon } from '@/components/Icon'
import { Page, PageHead } from '@/components/ui'

const TABS = [
  { id: 'general', label: 'General' },
  { id: 'appearance', label: 'Appearance' },
  { id: 'api', label: 'API & mode' },
  { id: 'about', label: 'About' },
] as const

type Tab = (typeof TABS)[number]['id']

export default function SettingsPage() {
  const settings = useApp((state) => state.settings)
  const session = useApp((state) => state.session)
  const models = useApp((state) => state.models)
  const updateSettings = useApp((state) => state.updateSettings)
  const logout = useApp((state) => state.logout)
  const localMode = useApp((state) => state.localMode)
  const enterLocalMode = useApp((state) => state.enterLocalMode)
  const exitLocalMode = useApp((state) => state.exitLocalMode)
  const setTheme = useApp((state) => state.setTheme)
  const toast = useApp((state) => state.toast)
  const router = useRouter()
  const [tab, setTab] = useState<Tab>('general')
  const [installEvent, setInstallEvent] = useState<{ prompt: () => Promise<void> } | null>(null)

  useEffect(() => {
    const handler = (event: Event) => {
      event.preventDefault()
      setInstallEvent(event as unknown as { prompt: () => Promise<void> })
    }
    window.addEventListener('beforeinstallprompt', handler)
    return () => window.removeEventListener('beforeinstallprompt', handler)
  }, [])

  return (
    <Page>
      <PageHead title="Settings" sub="Preferences stay in this browser. Your key lives server-side in an httpOnly cookie." />

      <div className="toolbar">
        <div className="seg" role="tablist" aria-label="Settings sections">
          {TABS.map((entry) => (
            <button key={entry.id} role="tab" aria-selected={tab === entry.id} aria-pressed={tab === entry.id} onClick={() => setTab(entry.id)}>
              {entry.label}
            </button>
          ))}
        </div>
      </div>

      {tab === 'general' ? (
        <>
          <div className="panel">
            <div className="panel-head">
              <h2>Build defaults</h2>
            </div>
            <div className="form-grid">
              <label className="field">
                <span className="field-label">Default model</span>
                <select
                  className="select"
                  value={settings.defaultModelId ?? ''}
                  onChange={(event) => {
                    updateSettings({ defaultModelId: event.target.value || null })
                    toast('good', 'Default model saved')
                  }}
                >
                  <option value="">Account default</option>
                  {models.map((model) => (
                    <option key={model.id} value={model.id}>
                      {model.name} · {model.billing}
                    </option>
                  ))}
                </select>
              </label>
              <label className="field">
                <span className="field-label">Default machine size</span>
                <select
                  className="select"
                  value={settings.defaultMachineSize}
                  onChange={(event) => updateSettings({ defaultMachineSize: event.target.value as MachineSize })}
                >
                  {['small', 'medium', 'large', 'ultra'].map((size) => (
                    <option key={size} value={size}>
                      {size}
                    </option>
                  ))}
                </select>
              </label>
              <label className="field">
                <span className="field-label">Cost alert threshold</span>
                <input
                  className="input"
                  type="number"
                  min={0}
                  step={1}
                  value={settings.costAlertThreshold}
                  onChange={(event) => updateSettings({ costAlertThreshold: Number(event.target.value) })}
                />
                <span className="field-hint">Toast when a single build passes this many dollars. 0 turns it off.</span>
              </label>
              <label className="field">
                <span className="field-label">Dictation</span>
                <span className="field-hint">
                  The mic in the chat bar uses the browser&apos;s speech recognition when available. Nothing is sent to
                  this app.
                </span>
              </label>
            </div>
          </div>

          <div className="panel">
            <div className="panel-head">
              <h2>Install</h2>
            </div>
            <div className="panel-body row" style={{ gap: 8 }}>
              <button
                className="btn"
                type="button"
                disabled={!installEvent}
                title={installEvent ? 'Install this app' : 'Your browser offers this once the app qualifies'}
                onClick={async () => {
                  await installEvent?.prompt()
                  setInstallEvent(null)
                }}
              >
                <Icon name="arrow-down" size={13} />
                Install Capy Build
              </button>
              <span className="faint tiny">
                {installEvent ? 'Ready to install on this device.' : 'Available in Chrome or Edge once the app is installable.'}
              </span>
            </div>
          </div>
        </>
      ) : null}

      {tab === 'appearance' ? (
        <div className="panel">
          <div className="panel-head">
            <h2>Theme</h2>
            <span className="faint tiny">{settings.themeId}</span>
          </div>
          <div className="cards" style={{ padding: 16 }}>
            {[
              { id: 'graphite', label: 'Graphite', hint: 'Neutral dark — the default' },
              { id: 'slate', label: 'Slate', hint: 'Cool dark with a blue accent' },
              { id: 'daylight', label: 'Daylight', hint: 'Light surface for bright rooms' },
            ].map((theme) => (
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
                <strong>{theme.label}</strong>
                <span className="faint tiny">{theme.hint}</span>
                {settings.themeId === theme.id ? (
                  <span className="chip chip-accent" style={{ alignSelf: 'flex-start' }}>
                    <Icon name="check" size={11} />
                    Active
                  </span>
                ) : null}
              </button>
            ))}
          </div>
        </div>
      ) : null}

      {tab === 'api' ? (
        <>
          <div className="panel">
            <div className="panel-head">
              <h2>Capy API</h2>
              <span className="faint tiny">{session.baseUrl}</span>
            </div>
            <div className="panel-body row-between">
              <span className="mono small">{session.hint ? `key …${session.hint}` : 'not signed in'}</span>
              <button
                className="btn"
                type="button"
                onClick={async () => {
                  await logout()
                  router.push('/login')
                }}
              >
                <Icon name="logout" size={13} />
                Sign out
              </button>
            </div>
          </div>

          <div className="panel">
            <div className="panel-head">
              <h2>Mode</h2>
              <span className="chip">{localMode ? 'local' : 'cloud'}</span>
            </div>
            <div className="panel-body stack" style={{ gap: 10 }}>
              <p className="faint small">
                Local mode keeps threads, messages and spend in this browser with no key and no network. Cloud mode talks
                to the Capy API through this app&apos;s proxy.
              </p>
              <button
                className={localMode ? 'btn' : 'btn btn-primary'}
                type="button"
                onClick={async () => {
                  if (localMode) {
                    await exitLocalMode()
                    router.push('/login')
                  } else {
                    await enterLocalMode()
                  }
                }}
                style={{ alignSelf: 'flex-start' }}
              >
                <Icon name="layers" size={13} />
                {localMode ? 'Switch back to cloud' : 'Try local mode'}
              </button>
            </div>
          </div>
        </>
      ) : null}

      {tab === 'about' ? (
        <div className="panel">
          <div className="panel-head">
            <h2>About</h2>
          </div>
          <div className="panel-body stack" style={{ gap: 10 }}>
            <p className="faint small">
              Capy Build is an open, community-built client for the Capy agent platform. It is not an official Capy
              offering. The browser never sees your API key: every request goes through this app&apos;s own proxy.
            </p>
            <div className="row" style={{ gap: 8 }}>
              <a className="btn btn-sm" href="https://docs.capy.ai/api-reference/overview" target="_blank" rel="noreferrer">
                <Icon name="external" size={12} />
                API reference
              </a>
              <a className="btn btn-sm" href="https://github.com/ZanderMullins/capy-build" target="_blank" rel="noreferrer">
                <Icon name="external" size={12} />
                Source
              </a>
            </div>
          </div>
        </div>
      ) : null}
    </Page>
  )
}
