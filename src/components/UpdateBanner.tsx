import { useEffect, useState } from 'react'
import type { UpdateStatus } from '../lib/bridge'

const usable = (input: unknown): UpdateStatus | null => {
  if (!input || typeof input !== 'object') return null
  const envelope = input as { ok?: boolean; data?: UpdateStatus }
  if ('ok' in envelope) return envelope.ok && envelope.data ? envelope.data : null
  return input as UpdateStatus
}

export function UpdateBanner() {
  const [status, setStatus] = useState<UpdateStatus | null>(null)
  const [dismissed, setDismissed] = useState(false)

  useEffect(() => {
    const bridge = typeof window !== 'undefined' ? window.capy?.updates : undefined
    if (!bridge) return undefined
    void bridge.status().then((value) => setStatus(usable(value)))
    return bridge.onStatus((next) => setStatus(next))
  }, [])

  if (!status || dismissed) return null
  if (!['available', 'downloading', 'ready', 'error'].includes(status.state)) return null

  let message = ''
  switch (status.state) {
    case 'downloading':
      message = `Downloading Capy Build ${status.percent}%`
      break
    case 'ready':
      message = `Capy Build ${status.version} is ready to install`
      break
    case 'available':
      message = `Capy Build ${status.version} is on the way`
      break
    case 'error':
      message = `Update check failed: ${status.message}`
      break
    default:
      message = ''
  }

  return (
    <div className={`update-banner update-${status.state}`} role="status">
      <span>{message}</span>
      {status.state === 'ready' ? (
        <button type="button" className="update-action" onClick={() => void window.capy?.updates.install()}>
          Restart &amp; install
        </button>
      ) : null}
      {status.state === 'error' ? (
        <button type="button" className="update-action" onClick={() => void window.capy?.updates.check()}>
          Retry
        </button>
      ) : null}
      <button type="button" className="update-dismiss" aria-label="Dismiss" onClick={() => setDismissed(true)}>
        ×
      </button>
    </div>
  )
}
