'use client'

import { useEffect, useRef, useState } from 'react'
import { useApp } from '@/lib/store'
import type { Delivery } from '@/lib/types'
import { Icon } from './Icon'

const DELIVERIES: Array<{ id: Delivery; label: string; hint: string }> = [
  { id: 'interrupt', label: 'Interrupt', hint: 'Cut the running step and take the message now' },
  { id: 'steer', label: 'Steer', hint: 'Land at the next step without cancelling work' },
  { id: 'queue', label: 'Queue', hint: 'Wait until the current work finishes' },
]

export function Composer() {
  const send = useApp((state) => state.send)
  const sending = useApp((state) => state.sending)
  const models = useApp((state) => state.models)
  const threadModel = useApp(
    (state) => state.threads.find((thread) => thread.id === state.activeThreadId)?.lastModelId ?? null,
  )
  const [text, setText] = useState('')
  const [delivery, setDelivery] = useState<Delivery>('interrupt')
  const [modelId, setModelId] = useState('')
  const area = useRef<HTMLTextAreaElement>(null)

  useEffect(() => {
    const onInsert = (event: Event) => {
      const detail = (event as CustomEvent<string>).detail
      setText((current) => (current ? `${current}\n${detail}` : detail))
      area.current?.focus()
    }
    window.addEventListener('capy:insert-prompt', onInsert)
    return () => window.removeEventListener('capy:insert-prompt', onInsert)
  }, [])

  const submit = () => {
    const body = text.trim()
    if (!body || sending) return
    setText('')
    void send(body, delivery, modelId || null)
  }

  return (
    <div className="composer">
      <div className="composer-box">
        <textarea
          ref={area}
          value={text}
          rows={3}
          placeholder="Message the agent — Enter to send, Shift+Enter for a newline"
          onChange={(event) => setText(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === 'Enter' && !event.shiftKey) {
              event.preventDefault()
              submit()
            }
          }}
        />
        <div className="composer-actions">
          <div className="composer-left">
            <div className="segmented" role="group" aria-label="Delivery">
              {DELIVERIES.map((option) => (
                <button
                  key={option.id}
                  type="button"
                  className={`segment${delivery === option.id ? ' segment-on' : ''}`}
                  title={option.hint}
                  onClick={() => setDelivery(option.id)}
                >
                  {option.label}
                </button>
              ))}
            </div>
            <select
              className="mini-select"
              value={modelId}
              title="Model for this message"
              onChange={(event) => setModelId(event.target.value)}
            >
              <option value="">{threadModel ? `Auto · ${threadModel}` : 'Auto model'}</option>
              {models.map((model) => (
                <option key={model.id} value={model.id}>
                  {model.name}
                </option>
              ))}
            </select>
          </div>
          <button className="primary-button" onClick={submit} disabled={sending || !text.trim()} type="button">
            <Icon name="send" size={15} />
            {sending ? 'Sending…' : 'Send'}
          </button>
        </div>
      </div>
    </div>
  )
}
