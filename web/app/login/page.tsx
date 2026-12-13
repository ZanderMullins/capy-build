'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { useApp } from '@/lib/store'
import { CapyMark } from '@/components/Brand'
import { Icon } from '@/components/Icon'

export default function LoginPage() {
  const login = useApp((state) => state.login)
  const enterLocalMode = useApp((state) => state.enterLocalMode)
  const [key, setKey] = useState('')
  const [baseUrl, setBaseUrl] = useState('')
  const [busy, setBusy] = useState(false)
  const [touched, setTouched] = useState(false)
  const [demo, setDemo] = useState(false)
  const router = useRouter()

  useEffect(() => {
    let live = true
    void fetch('/api/demo')
      .then((response) => (response.ok ? response.json() : { enabled: false }))
      .then((body: { enabled?: boolean }) => {
        if (live) setDemo(Boolean(body.enabled))
      })
      .catch(() => undefined)
    return () => {
      live = false
    }
  }, [])

  const enterDemo = async () => {
    setBusy(true)
    const response = await fetch('/api/demo', { method: 'POST' })
    setBusy(false)
    if (response.ok) {
      await useApp.getState().boot()
      router.push('/home')
    }
  }

  const submit = async () => {
    setTouched(true)
    if (!key.trim() || busy) return
    setBusy(true)
    const ok = await login(key.trim(), baseUrl.trim())
    setBusy(false)
    if (ok) router.push('/builds')
  }

  return (
    <div className="login">
      <div className="login-card">
        <div className="login-brand">
          <CapyMark size={28} />
          <div>
            <h1>Capy Build</h1>
            <p className="faint small">The builder client for the Capy agent platform.</p>
          </div>
        </div>

        {demo ? (
          <div className="login-demo">
            <button className="btn btn-primary" type="button" onClick={() => void enterDemo()} disabled={busy}>
              <Icon name="play" size={14} />
              Open the demo workspace
            </button>
            <span className="faint tiny">
              A seeded workspace with sample builds, issues and machines — no key, no real account.
            </span>
          </div>
        ) : null}

        <label className="field">
          <span className="field-label">Capy API key</span>
          <input
            className="input"
            type="password"
            value={key}
            autoFocus
            placeholder="capy_sk_…"
            spellCheck={false}
            aria-invalid={Boolean(touched && !key.trim())}
            onChange={(event) => setKey(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === 'Enter') void submit()
            }}
          />
          {touched && !key.trim() ? <span className="field-error">A key is required.</span> : null}
          <span className="field-hint">
            Mint a key in Capy under Settings → API. It is sealed in an httpOnly cookie on this server and never reaches
            the browser.
          </span>
        </label>

        <label className="field">
          <span className="field-label">API base URL</span>
          <input
            className="input"
            value={baseUrl}
            placeholder="https://api.capy.ai/api/v1"
            spellCheck={false}
            onChange={(event) => setBaseUrl(event.target.value)}
          />
          <span className="field-hint">Leave empty to use the server default.</span>
        </label>

        <button className="btn btn-primary" onClick={submit} disabled={busy || !key.trim()} type="button" style={{ justifyContent: 'center' }}>
          <Icon name="key" size={14} />
          {busy ? 'Verifying…' : 'Sign in'}
        </button>

        <button
          className="btn"
          type="button"
          onClick={async () => {
            await enterLocalMode()
            router.push('/builds')
          }}
          style={{ justifyContent: 'center' }}
        >
          <Icon name="layers" size={14} />
          Try local mode — no key, nothing leaves this device
        </button>

        <p className="login-foot">
          Capy Build is an open, community client. It is not an official Capy offering.
        </p>
      </div>
    </div>
  )
}
