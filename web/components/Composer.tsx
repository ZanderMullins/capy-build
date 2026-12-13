'use client'

import { useEffect, useMemo, useRef, useState } from 'react'
import { useApp } from '@/lib/store'
import type { Delivery, MachineSize } from '@/lib/types'
import { api } from '@/lib/api'
import { outbox, type OutboxItem } from '@/lib/queue'
import { drafts } from '@/lib/drafts'
import { money } from '@/lib/format'
import { Icon } from './Icon'

const MODES: Array<{ id: Delivery; icon: 'bolt' | 'arrow' | 'clock'; label: string; hint: string }> = [
  { id: 'interrupt', icon: 'bolt', label: 'Interrupt', hint: 'Stop the running step and take this message now' },
  { id: 'steer', icon: 'arrow', label: 'Steer', hint: 'Land at the agent’s next step without cancelling work' },
  { id: 'queue', icon: 'clock', label: 'Queue', hint: 'Wait until the current work finishes' },
]

const MACHINES: Array<{ id: MachineSize; label: string; hint: string }> = [
  { id: 'small', label: 'Small', hint: '1 CPU · 4 GB' },
  { id: 'medium', label: 'Medium', hint: '2 CPU · 8 GB' },
  { id: 'large', label: 'Large', hint: '4 CPU · 16 GB' },
  { id: 'ultra', label: 'Ultra', hint: '8 CPU · 32 GB' },
]

const COMMANDS = [
  { id: 'attach', label: 'Attach files' },
  { id: 'stop', label: 'Stop the run' },
  { id: 'clear', label: 'Clear the composer' },
]

interface SpeechRecognitionLike {
  start: () => void
  stop: () => void
  onresult: ((event: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null
  onend: (() => void) | null
}

export function ChatBar({
  onSubmit,
  busy: externalBusy = false,
  placeholder = 'Message Capy Build',
  showDelivery = true,
}: {
  onSubmit?: (text: string, options: { modelId: string | null; files: Array<{ fileId: string; name: string }> }) => Promise<void> | void
  busy?: boolean
  placeholder?: string
  showDelivery?: boolean
}) {
  const send = useApp((state) => state.send)
  const sending = useApp((state) => state.sending)
  const models = useApp((state) => state.models)
  const interrupt = useApp((state) => state.interrupt)
  const settings = useApp((state) => state.settings)
  const updateSettings = useApp((state) => state.updateSettings)
  const balance = useApp((state) => state.balance)
  const toast = useApp((state) => state.toast)
  const running = useApp((state) => {
    const id = state.activeThreadId
    return id ? Boolean(state.feeds[id]?.running) : false
  })
  const threadModel = useApp(
    (state) => state.threads.find((thread) => thread.id === state.activeThreadId)?.lastModelId ?? null,
  )
  const threadId = useApp((state) => state.activeThreadId)
  const threadCost = useApp((state) => {
    const thread = state.threads.find((item) => item.id === state.activeThreadId)
    return thread?.usage?.totalCredits ?? 0
  })

  const threadMessages = useApp((state) => {
    const id = state.activeThreadId
    return id ? (state.feeds[id]?.items.length ?? 0) : 0
  })

  const [text, setText] = useState('')
  const draftThread = useRef<string | null>(null)
  const [delivery, setDelivery] = useState<Delivery>('interrupt')
  const [modelId, setModelId] = useState('')
  const [menu, setMenu] = useState<'model' | 'device' | 'mode' | 'usage' | null>(null)
  const estimate = useMemo(() => {
    if (!text.trim() || text.length < 24) return null
    const perMessage = threadCost > 0 && threadMessages > 0 ? threadCost / threadMessages : 0.02
    return Math.max(0.01, perMessage * Math.min(2.5, 0.6 + text.length / 700))
  }, [text, threadCost, threadMessages])
  const [files, setFiles] = useState<Array<{ fileId: string; name: string }>>([])
  const [uploading, setUploading] = useState(false)
  const [queued, setQueued] = useState<OutboxItem[]>([])
  const [listening, setListening] = useState(false)
  const area = useRef<HTMLTextAreaElement>(null)
  const picker = useRef<HTMLInputElement>(null)
  const wrap = useRef<HTMLDivElement>(null)
  const recognition = useRef<SpeechRecognitionLike | null>(null)

  useEffect(() => {
    if (draftThread.current === threadId) return
    draftThread.current = threadId
    setText(drafts.get(threadId))
    // A restored draft should be ready to send the moment the tab opens.
    requestAnimationFrame(() => area.current?.focus())
  }, [threadId])

  useEffect(() => {
    setQueued(outbox.list())
    return outbox.autoFlush((items) => setQueued([...items]))
  }, [])

  useEffect(() => {
    const focus = () => area.current?.focus()
    const insert = (event: Event) => {
      const detail = (event as CustomEvent<string>).detail
      setText((current) => (current ? `${current}\n${detail}` : detail))
      area.current?.focus()
    }
    window.addEventListener('capy:focus-composer', focus)
    window.addEventListener('capy:insert-prompt', insert)
    return () => {
      window.removeEventListener('capy:focus-composer', focus)
      window.removeEventListener('capy:insert-prompt', insert)
    }
  }, [])

  useEffect(() => {
    const node = area.current
    if (!node) return
    node.style.height = 'auto'
    node.style.height = `${Math.min(node.scrollHeight, 190)}px`
  }, [text])

  useEffect(() => {
    if (!menu) return undefined
    const onDown = (event: MouseEvent) => {
      if (!wrap.current?.contains(event.target as Node)) setMenu(null)
    }
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setMenu(null)
    }
    window.addEventListener('mousedown', onDown)
    window.addEventListener('keydown', onKey)
    return () => {
      window.removeEventListener('mousedown', onDown)
      window.removeEventListener('keydown', onKey)
    }
  }, [menu])

  const submit = async () => {
    const body = text.trim()
    if ((!body && !files.length) || sending || externalBusy) return
    const attached = files
    setText('')
    drafts.clear(threadId)
    setFiles([])
    if (onSubmit) {
      await onSubmit(body, { modelId: modelId || null, files: attached })
      return
    }
    void send(body, delivery, modelId || null, attached.length ? attached : undefined)
  }

  const upload = async (list: FileList | null) => {
    if (!list?.length) return
    setUploading(true)
    try {
      const uploaded = await api.files.upload(list)
      setFiles((current) => [...current, ...uploaded])
    } catch (error) {
      toast('bad', 'Upload failed', error instanceof Error ? error.message : String(error))
    }
    setUploading(false)
  }

  const toggleMic = () => {
    const Ctor =
      (window as unknown as { webkitSpeechRecognition?: new () => SpeechRecognitionLike }).webkitSpeechRecognition
    if (!Ctor) {
      toast('info', 'Voice input unavailable', 'This browser does not expose speech recognition.')
      return
    }
    if (listening) {
      recognition.current?.stop()
      setListening(false)
      return
    }
    const instance = new Ctor()
    recognition.current = instance
    instance.onresult = (event) => {
      const transcript = Array.from({ length: event.results.length }, (_, index) => event.results[index][0].transcript).join(' ')
      setText((current) => (current ? `${current} ${transcript}` : transcript))
    }
    instance.onend = () => setListening(false)
    instance.start()
    setListening(true)
  }

  const slash = text.startsWith('/')
  const slashQuery = slash ? text.slice(1).trim().toLowerCase() : ''
  const commands = COMMANDS.filter((command) => !slashQuery || command.label.toLowerCase().includes(slashQuery))
  const modelLabel = models.find((model) => model.id === (modelId || threadModel))?.name ?? 'Auto'
  const mode = MODES.find((entry) => entry.id === delivery) ?? MODES[0]
  const machine = MACHINES.find((entry) => entry.id === settings.defaultMachineSize) ?? MACHINES[1]
  const remaining = balance && !balance.unlimited && balance.remainingDollars !== null ? balance.remainingDollars : null
  const cost = threadCost / 1000

  return (
    <div className="composer-dock">
      {queued.length ? (
        <div className="outbox" role="status">
          <Icon name="clock" size={13} />
          <span className="grow">
            {queued.length} message{queued.length === 1 ? '' : 's'} queued offline
          </span>
          <button
            className="code-copy"
            type="button"
            onClick={async () => {
              const result = await outbox.flush()
              if (result.sent) toast('good', 'Outbox drained', `${result.sent} sent.`)
            }}
          >
            Retry now
          </button>
        </div>
      ) : null}

      <div className="composer" ref={wrap}>
        <div className="chat-field">
          <button
            className="chat-plus"
            type="button"
            title="Attach files"
            aria-label="Attach files"
            onClick={() => picker.current?.click()}
            disabled={uploading}
          >
            <Icon name={uploading ? 'refresh' : 'plus'} size={16} className={uploading ? 'pulse' : undefined} />
          </button>
          <textarea
            ref={area}
            data-composer
            value={text}
            rows={1}
            spellCheck={false}
            aria-label={placeholder}
            placeholder={placeholder}
            onChange={(event) => {
              setText(event.target.value)
              drafts.set(threadId, event.target.value)
            }}
            onKeyDown={(event) => {
              if (event.key === 'Enter' && !event.shiftKey) {
                event.preventDefault()
                void submit()
              }
            }}
          />
          <button
            className="chat-mic"
            type="button"
            aria-pressed={listening}
            title={listening ? 'Stop dictation' : 'Dictate'}
            aria-label="Dictate"
            onClick={toggleMic}
          >
            <Icon name={listening ? 'stop' : 'circle-dot'} size={15} />
          </button>
        </div>

        <input
          ref={picker}
          data-file-input
          type="file"
          multiple
          hidden
          onChange={(event) => {
            void upload(event.target.files)
            event.target.value = ''
          }}
        />

        {files.length || estimate !== null ? (
          <div className="composer-chips">
            {files.map((file) => (
              <span className="attach-chip" key={file.fileId}>
                <Icon name="paperclip" size={11} />
                <span className="nm">{file.name}</span>
                <button
                  type="button"
                  aria-label={`Remove ${file.name}`}
                  onClick={() => setFiles((current) => current.filter((entry) => entry.fileId !== file.fileId))}
                >
                  <Icon name="x" size={10} />
                </button>
              </span>
            ))}
            {estimate !== null ? (
              <span className="ctx-chip" data-warm="true" title="Estimated spend for this message, from this thread's own cost per message">
                <Icon name="gauge" size={11} />
                est. <b>{money(estimate)}</b>
              </span>
            ) : null}
          </div>
        ) : null}

        <div className="chat-row">
          <button
            className="pill-btn"
            type="button"
            aria-pressed={menu === 'model'}
            onClick={() => setMenu(menu === 'model' ? null : 'model')}
            title="Model and reasoning for this message"
          >
            <Icon name="spark" size={12} />
            <span className="truncate">{modelLabel}</span>
            <Icon name="chevron-down" size={9} />
          </button>

          <button
            className="pill-btn"
            type="button"
            aria-pressed={menu === 'device'}
            onClick={() => setMenu(menu === 'device' ? null : 'device')}
            title="Machine for new builds"
          >
            <Icon name="cpu" size={12} />
            <span className="truncate">Cloud · {machine.label}</span>
            <Icon name="chevron-down" size={9} />
          </button>

          {showDelivery ? (
            <button
              className="pill-btn"
              data-warm={mode.id === 'interrupt' ? 'true' : undefined}
              type="button"
              aria-pressed={menu === 'mode'}
              onClick={() => setMenu(menu === 'mode' ? null : 'mode')}
              title={mode.hint}
            >
              <Icon name={mode.icon} size={12} />
              <span>{mode.label}</span>
            </button>
          ) : null}

          <button
            className="pill-btn"
            type="button"
            aria-pressed={menu === 'usage'}
            onClick={() => setMenu(menu === 'usage' ? null : 'usage')}
            title="Token and credit usage"
          >
            <Icon name="gauge" size={12} />
            <span className="num">{cost > 0 ? `${money(cost)} spent` : remaining !== null ? `${money(remaining)} left` : 'unlimited'}</span>
          </button>

          <span className="grow" />

          {running ? (
            <button className="pill-btn" type="button" onClick={() => void interrupt()} title="Stop the run">
              <Icon name="stop" size={11} />
              Stop
            </button>
          ) : null}
          <button
            className="send-btn"
            type="button"
            onClick={() => void submit()}
            disabled={(!text.trim() && !files.length) || sending || externalBusy}
            title="Send (Enter)"
            aria-label="Send"
          >
            <Icon name={sending || externalBusy ? 'refresh' : 'send'} size={15} className={sending || externalBusy ? 'pulse' : undefined} />
          </button>
        </div>

        {menu === 'model' ? (
          <div className="popup">
            <div className="menu-label">Model</div>
            <button
              type="button"
              className="popup-item"
              data-on={!modelId}
              onClick={() => {
                setModelId('')
                setMenu(null)
              }}
            >
              <span>Auto{threadModel ? ` · ${threadModel}` : ''}</span>
              <span className="pi-hint">thread default</span>
            </button>
            {models.map((model) => (
              <button
                key={model.id}
                type="button"
                className="popup-item"
                data-on={modelId === model.id}
                onClick={() => {
                  setModelId(model.id)
                  setMenu(null)
                }}
              >
                <span>{model.name}</span>
                <span className="pi-hint">
                  {model.reasoningModes?.length ? model.reasoningModes.join(' / ') : model.billing}
                </span>
              </button>
            ))}
          </div>
        ) : null}

        {menu === 'device' ? (
          <div className="popup">
            <div className="menu-label">Machine for new builds</div>
            {MACHINES.map((entry) => (
              <button
                key={entry.id}
                type="button"
                className="popup-item"
                data-on={settings.defaultMachineSize === entry.id}
                onClick={() => {
                  updateSettings({ defaultMachineSize: entry.id })
                  setMenu(null)
                }}
              >
                <Icon name="cpu" size={13} />
                <span>{entry.label}</span>
                <span className="pi-hint">{entry.hint}</span>
              </button>
            ))}
            <div className="menu-sep" />
            <button
              className="popup-item"
              type="button"
              onClick={() => {
                setMenu(null)
                window.location.assign('/docks')
              }}
            >
              <Icon name="server" size={13} />
              <span>Pair this device…</span>
            </button>
          </div>
        ) : null}

        {menu === 'mode' ? (
          <div className="popup">
            <div className="menu-label">Delivery</div>
            {MODES.map((entry) => (
              <button
                key={entry.id}
                type="button"
                className="popup-item"
                data-on={delivery === entry.id}
                onClick={() => {
                  setDelivery(entry.id)
                  setMenu(null)
                }}
              >
                <Icon name={entry.icon} size={13} />
                <span>{entry.label}</span>
                <span className="pi-hint">{entry.hint}</span>
              </button>
            ))}
          </div>
        ) : null}

        {menu === 'usage' ? (
          <div className="popup" style={{ minWidth: 260 }}>
            <div className="menu-label">Usage</div>
            <div className="info-row">
              <span className="faint tiny">This build</span>
              <span className="mono">{money(cost)}</span>
            </div>
            <div className="info-row">
              <span className="faint tiny">Credit left</span>
              <span className="mono">{remaining !== null ? money(remaining) : 'unlimited'}</span>
            </div>
            <div className="info-row">
              <span className="faint tiny">Remaining credit</span>
              <span className="mono">{remaining !== null ? money(remaining) : 'unlimited'}</span>
            </div>
            <button
              className="menu-item"
              type="button"
              onClick={() => {
                setMenu(null)
                window.location.assign('/armor')
              }}
            >
              <Icon name="gauge" size={13} />
              Open usage
            </button>
          </div>
        ) : null}

        {slash ? (
          <div className="popup">
            <div className="menu-label">Commands</div>
            {commands.map((command) => (
              <button
                key={command.id}
                type="button"
                className="popup-item"
                onClick={() => {
                  setText('')
                  if (command.id === 'attach') picker.current?.click()
                  if (command.id === 'stop') void interrupt()
                }}
              >
                <span className="mono">/{command.id}</span>
                <span className="pi-hint">{command.label}</span>
              </button>
            ))}
            {!commands.length ? <div className="inline-empty">No command matches.</div> : null}
          </div>
        ) : null}
      </div>

      <div className="composer-hint">
        <span>
          <kbd>↵</kbd> send · <kbd>⇧↵</kbd> newline
        </span>
        <span className="grow" />
        <span>{showDelivery ? delivery : 'new conversation'}</span>
      </div>
    </div>
  )
}
