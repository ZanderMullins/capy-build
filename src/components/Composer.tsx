import { useEffect, useRef, useState } from 'react'
import type { Delivery } from '@shared/types'
import { useStore } from '../lib/store'
import { Icon } from './Icon'

const DELIVERIES: Array<{ id: Delivery; label: string; hint: string }> = [
  { id: 'interrupt', label: 'Interrupt', hint: 'Cut the running step and take the message now' },
  { id: 'steer', label: 'Steer', hint: 'Land at the next step without cancelling work' },
  { id: 'queue', label: 'Queue', hint: 'Wait until the current work finishes' },
]

export function Composer({ disabled }: { disabled: boolean }) {
  const send = useStore((state) => state.send)
  const sending = useStore((state) => state.sending)
  const models = useStore((state) => state.models)
  const threadModel = useStore(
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
          placeholder={disabled ? 'Open a thread to message the agent' : 'Message the agent — Enter to send, Shift+Enter for a newline'}
          rows={3}
          disabled={disabled || sending}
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
                  className={`segment${delivery === option.id ? ' segment-on' : ''}`}
                  title={option.hint}
                  onClick={() => setDelivery(option.id)}
                  type="button"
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
          <button className="primary-button" onClick={submit} disabled={disabled || sending || !text.trim()} type="button">
            <Icon name="send" size={15} />
            {sending ? 'Sending…' : 'Send'}
          </button>
        </div>
      </div>
    </div>
  )
}
