'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { useApp } from '@/lib/store'
import type { MachineSize } from '@/lib/types'
import { Icon } from '@/components/Icon'

export default function SettingsPage() {
  const settings = useApp((state) => state.settings)
  const session = useApp((state) => state.session)
  const models = useApp((state) => state.models)
  const updateSettings = useApp((state) => state.updateSettings)
  const logout = useApp((state) => state.logout)
  const localMode = useApp((state) => state.localMode)
  const enterLocalMode = useApp((state) => state.enterLocalMode)
  const exitLocalMode = useApp((state) => state.exitLocalMode)
  const router = useRouter()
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
    <section className="page">
      <header className="page-head">
        <div>
          <h1>Settings</h1>
          <p className="muted">Your key lives on the server in an httpOnly cookie; preferences stay in this browser.</p>
        </div>
      </header>

      <div className="panel">
        <div className="panel-head">
          <h2>Capy API</h2>
          <span className="muted small">{session.baseUrl}</span>
        </div>
        <div className="detail-line">
          <span className="field-label">API key</span>
          <span className="mono-list">{session.hint ? `…${session.hint}` : 'not signed in'}</span>
          <button
            className="ghost-button"
            type="button"
            onClick={async () => {
              await logout()
              router.push('/login')
            }}
          >
            <Icon name="key" size={14} />
            Sign out
          </button>
        </div>
      </div>

      <div className="panel">
        <div className="panel-head">
          <h2>App &amp; mode</h2>
          <span className="muted small">{localMode ? 'local mode' : 'cloud mode'}</span>
        </div>
        <p className="panel-body muted small">
          Local mode keeps threads, messages, and spend in this browser with no key and no network. Cloud mode
          talks to the Capy API through this app&apos;s proxy. Installing the app adds it to your dock or home screen.
        </p>
        <div className="page-actions">
          <button
            className={localMode ? 'ghost-button' : 'primary-button'}
            type="button"
            onClick={async () => {
              if (localMode) {
                await exitLocalMode()
                router.push('/login')
              } else {
                await enterLocalMode()
              }
            }}
          >
            <Icon name="layers" size={15} />
            {localMode ? 'Switch back to cloud' : 'Try local mode'}
          </button>
          <button
            className="ghost-button"
            type="button"
            disabled={!installEvent}
            title={installEvent ? 'Install this app' : 'Your browser will offer this once the app qualifies'}
            onClick={async () => {
              await installEvent?.prompt()
              setInstallEvent(null)
            }}
          >
            <Icon name="arrow" size={15} style={{ transform: 'rotate(90deg)' }} />
            Install app
          </button>
        </div>
      </div>

      <div className="panel">
        <div className="panel-head">
          <h2>Build defaults</h2>
        </div>
        <div className="form-grid">
          <label className="field">
            <span className="field-label">Default model</span>
            <select
              value={settings.defaultModelId ?? ''}
              onChange={(event) => updateSettings({ defaultModelId: event.target.value || null })}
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
        </div>
      </div>

      <div className="panel">
        <div className="panel-head">
          <h2>About</h2>
        </div>
        <p className="panel-body muted small">
          Capy Build is an open, community-built client for the Capy agent platform. It is not an official Capy offering.
          The browser never sees your API key: every request goes through this app&apos;s own proxy.
        </p>
        <a className="ghost-button" href="https://docs.capy.ai/api-reference/overview" target="_blank" rel="noreferrer">
          <Icon name="external" size={14} />
          API reference
        </a>
      </div>
    </section>
  )
}
