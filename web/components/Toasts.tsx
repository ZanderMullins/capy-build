'use client'

import { useApp } from '@/lib/store'
import { Icon } from './Icon'
import { CapyFaceImg } from './Brand'

export function Toasts() {
  const toasts = useApp((state) => state.toasts)
  const dismiss = useApp((state) => state.dismissToast)
  if (!toasts.length) return null
  return (
    <div className="toasts">
      {toasts.map((toast) => (
        <div key={toast.id} className={`toast toast-${toast.kind}`}>
          <span className="toast-face">
            <CapyFaceImg face={toast.kind === 'bad' ? 'detective' : toast.kind === 'warn' ? 'scientist' : 'captain'} size={26} />
          </span>
          <div className="toast-body">
            <strong>{toast.title}</strong>
            {toast.body ? <span>{toast.body}</span> : null}
          </div>
          <button className="icon-button" onClick={() => dismiss(toast.id)} aria-label="Dismiss">
            <Icon name="x" size={14} />
          </button>
        </div>
      ))}
    </div>
  )
}
