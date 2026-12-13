'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { useApp } from '@/lib/store'
import { CapyArt, CapyMark } from '@/components/Brand'
import { Icon } from '@/components/Icon'

export default function LoginPage() {
  const login = useApp((state) => state.login)
  const enterLocalMode = useApp((state) => state.enterLocalMode)
  const [key, setKey] = useState('')
  const [baseUrl, setBaseUrl] = useState('')
  const [busy, setBusy] = useState(false)
  const router = useRouter()

  const submit = async () => {
    if (!key.trim() || busy) return
    setBusy(true)
    // Empty means "use the server's configured CAPY_API_BASE".
    const ok = await login(key.trim(), baseUrl.trim())
    setBusy(false)
    if (ok) router.push('/builds')
  }

  return (
    <>
      <div className="aurora" aria-hidden="true">
        <span />
        <span />
        <span />
      </div>
      <div className="login">
        <div className="login-card">
          <div className="login-hero">
            <span className="login-halo" aria-hidden="true" />
            <CapyArt />
          </div>
          <div className="brand brand-large">
            <span className="brand-mark">
              <CapyMark size={30} />
            </span>
            <div>
              <h1>Capy Build</h1>
              <p className="muted">Your capybara for the Capy agent platform.</p>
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
              Mint a key in Capy under Settings → API. It is sealed in an httpOnly cookie on this server and never
              reaches the browser.
            </span>
          </label>

          <label className="field">
            <span className="field-label">API base URL</span>
            <input
              value={baseUrl}
              placeholder="https://api.capy.ai/api/v1"
              spellCheck={false}
              onChange={(event) => setBaseUrl(event.target.value)}
            />
          </label>

          <button className="primary-button wide" onClick={submit} disabled={busy || !key.trim()} type="button">
            <Icon name="key" size={16} />
            {busy ? 'Verifying…' : 'Sign in'}
          </button>

          <button
            className="ghost-button wide"
            type="button"
            onClick={async () => {
              await enterLocalMode()
              router.push('/builds')
            }}
          >
            <Icon name="layers" size={15} />
            Try local mode — no key, nothing leaves this device
          </button>

          <p className="login-foot muted">
            Capy Build is an open, community client. It is not an official Capy offering.
          </p>
        </div>
      </div>
    </>
  )
}
