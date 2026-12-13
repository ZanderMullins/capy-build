import { useEffect, useState } from 'react'
import type { MachineSize } from '@shared/types'
import { useStore } from '../lib/store'
import { Icon } from '../components/Icon'

export function SettingsView() {
  const settings = useStore((state) => state.settings)
  const auth = useStore((state) => state.auth)
  const models = useStore((state) => state.models)
  const updateSettings = useStore((state) => state.updateSettings)
  const logout = useStore((state) => state.logout)
  const [baseUrl, setBaseUrl] = useState(settings.apiBaseUrl)

  useEffect(() => setBaseUrl(settings.apiBaseUrl), [settings.apiBaseUrl])

  return (
    <section className="page">
      <header className="page-head">
        <div>
          <h1>Settings</h1>
          <p className="muted">Everything here lives on this machine only.</p>
        </div>
      </header>

      <div className="panel">
        <div className="panel-head">
          <h2>Capy API</h2>
          <span className="muted small">{auth?.encrypted ? 'key stored in OS keychain' : 'key stored on disk'}</span>
        </div>
        <label className="field">
          <span className="field-label">API base URL</span>
          <div className="inline-field wide">
            <input value={baseUrl} spellCheck={false} onChange={(event) => setBaseUrl(event.target.value)} />
            <button
              className="ghost-button"
              type="button"
              onClick={() => void updateSettings({ apiBaseUrl: baseUrl.trim() || settings.apiBaseUrl })}
            >
              Save
            </button>
          </div>
          <span className="field-hint">Defaults to https://api.capy.ai/api/v1</span>
        </label>

        <div className="detail-line">
          <span className="field-label">API key</span>
          <span className="mono-list">{auth?.hint ?? 'not signed in'}</span>
          <button className="ghost-button" type="button" onClick={() => void logout()}>
            <Icon name="key" size={14} />
            Sign out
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
              onChange={(event) => void updateSettings({ defaultModelId: event.target.value || null })}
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
              onChange={(event) => void updateSettings({ defaultMachineSize: event.target.value as MachineSize })}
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
          Capy Build is an open, community-built desktop client for the Capy agent platform. It is not an official Capy
          offering. Your API key never leaves this machine except as a bearer token to the Capy API you configure above.
        </p>
        <button
          className="ghost-button"
          type="button"
          onClick={() => void window.capy?.app.openExternal('https://docs.capy.ai/api-reference/overview')}
        >
          <Icon name="external" size={14} />
          API reference
        </button>
      </div>
    </section>
  )
}
