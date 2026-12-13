import { useState } from 'react'
import { useStore } from '../lib/store'
import { Icon } from '../components/Icon'

export function LoginView() {
  const login = useStore((state) => state.login)
  const ready = useStore((state) => state.ready)
  const noBridge = useStore((state) => state.noBridge)
  const [key, setKey] = useState('')
  const [busy, setBusy] = useState(false)

  const submit = async () => {
    if (!key.trim() || busy) return
    setBusy(true)
    await login(key.trim())
    setBusy(false)
    setKey('')
  }

  return (
    <div className="login">
      <div className="login-card">
        <div className="brand brand-large">
          <span className="brand-mark">⌘</span>
          <div>
            <h1>Capy Build</h1>
            <p className="muted">The builder's front door for the Capy agent platform.</p>
          </div>
        </div>

        <label className="field">
          <span className="field-label">Capy API key</span>
          <input
            type="password"
            value={key}
            autoFocus
            placeholder="capy_sk_…"
            spellCheck={false}
            onChange={(event) => setKey(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === 'Enter') void submit()
            }}
          />
          <span className="field-hint">
            Mint a key in Capy under Settings → API. It is stored encrypted on this machine with your OS keychain and is
            only ever sent to <code>api.capy.ai</code>.
          </span>
        </label>

        <button className="primary-button wide" onClick={submit} disabled={busy || !key.trim() || !ready} type="button">
          <Icon name="key" size={16} />
          {busy ? 'Verifying…' : 'Sign in'}
        </button>

        {noBridge ? (
          <p className="banner banner-warn">
            The desktop bridge is not loaded. Open the app through Electron — <code>npm run dev</code> — rather than in a
            plain browser.
          </p>
        ) : null}

        <p className="login-foot muted">
          Capy Build is an open, community client. It is not an official Capy offering.
        </p>
      </div>
    </div>
  )
}
