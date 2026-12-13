'use client'

import { useEffect, useMemo, useRef, useState } from 'react'
import { useApp } from '@/lib/store'
import type { Delivery } from '@/lib/types'
import { money } from '@/lib/format'
import { api } from '@/lib/api'
import { CapyFaceImg } from './Brand'
import { MascotCompanion } from './MascotCompanion'
import { Icon } from './Icon'

const MODES: Array<{ id: Delivery; icon: string; label: string; hint: string }> = [
  { id: 'interrupt', icon: 'bolt', label: 'Interrupt', hint: 'Cut the running step and take this message now' },
  { id: 'steer', icon: 'arrow', label: 'Steer', hint: 'Land at the agent’s next step without cancelling work' },
  { id: 'queue', icon: 'clock', label: 'Queue', hint: 'Wait until the current work finishes' },
]

const SUGGESTIONS = [
  { label: 'Explain the last change', text: 'Explain the last change you made and why, in five sentences.' },
  { label: 'Fix the failing check', text: 'Find the failing check, fix the cause, and prove it with the command output.' },
  { label: 'Tighten the tests', text: 'Add tests around what you just shipped, including the edge cases you skipped.' },
  { label: 'Ship it', text: 'Open the pull request, watch CI, and report the final state with the link.' },
]

export function Composer() {
  const send = useApp((state) => state.send)
  const sending = useApp((state) => state.sending)
  const models = useApp((state) => state.models)
  const interrupt = useApp((state) => state.interrupt)
  const running = useApp((state) => {
    const id = state.activeThreadId
    return id ? Boolean(state.feeds[id]?.running) : false
  })
  const threadModel = useApp(
    (state) => state.threads.find((thread) => thread.id === state.activeThreadId)?.lastModelId ?? null,
  )
  const balance = useApp((state) => state.balance)
  const toast = useApp((state) => state.toast)
  const registry = useApp((state) => state.registry)

  const [text, setText] = useState('')
  const [delivery, setDelivery] = useState<Delivery>('interrupt')
  const [modelId, setModelId] = useState('')
  const [menu, setMenu] = useState<'model' | 'tools' | null>(null)
  const [files, setFiles] = useState<Array<{ fileId: string; name: string }>>([])
  const [uploading, setUploading] = useState(false)
  const picker = useRef<HTMLInputElement>(null)
  const slash = text.startsWith('/')
  const slashQuery = slash ? text.slice(1).trim().toLowerCase() : ''
  const area = useRef<HTMLTextAreaElement>(null)
  const wrap = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const onInsert = (event: Event) => {
      const detail = (event as CustomEvent<string>).detail
      setText((current) => (current ? `${current}\n${detail}` : detail))
      area.current?.focus()
    }
    window.addEventListener('capy:insert-prompt', onInsert)
    return () => window.removeEventListener('capy:insert-prompt', onInsert)
  }, [])

  useEffect(() => {
    const node = area.current
    if (!node) return
    node.style.height = 'auto'
    node.style.height = `${Math.min(node.scrollHeight, 220)}px`
  }, [text])

  useEffect(() => {
    if (!menu) return undefined
    const onClick = (event: MouseEvent) => {
      if (!wrap.current?.contains(event.target as Node)) setMenu(null)
    }
    window.addEventListener('mousedown', onClick)
    return () => window.removeEventListener('mousedown', onClick)
  }, [menu])

  const prompts = useMemo(
    () => registry.filter((addon) => addon.kind === 'playbook' || addon.kind === 'ui').slice(0, 4),
    [registry],
  )

  const estimate = Math.max(1, Math.round(text.trim().length / 4))

  const submit = () => {
    const body = text.trim()
    if ((!body && !files.length) || sending) return
    const attached = files
    setText('')
    setFiles([])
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

  const COMMANDS = [
    { id: 'attach', label: 'Attach files', hint: 'upload', run: () => picker.current?.click() },
    { id: 'stop', label: 'Stop this run', hint: 'interrupt', run: () => void interrupt() },
    { id: 'clear', label: 'Clear the composer', hint: 'reset', run: () => setText('') },
    { id: 'new', label: 'Start a new build', hint: 'navigate', run: () => { window.location.href = '/new' } },
    { id: 'armor', label: 'Open token armor', hint: 'navigate', run: () => { window.location.href = '/armor' } },
    { id: 'issues', label: 'Open issues', hint: 'navigate', run: () => { window.location.href = '/issues' } },
  ].filter((command) => !slashQuery || command.label.toLowerCase().includes(slashQuery));


  const modelLabel = models.find((model) => model.id === (modelId || threadModel))?.name ?? 'Auto'

  return (
    <div className="composer" ref={wrap}>
      {text.trim().length === 0 ? (
        <div className="suggestions">
          {SUGGESTIONS.map((suggestion) => (
            <button
              key={suggestion.label}
              type="button"
              className="suggestion"
              onClick={() => {
                setText(suggestion.text)
                area.current?.focus()
              }}
            >
              {suggestion.label}
            </button>
          ))}
        </div>
      ) : null}

      <div className={`composer-box${running ? ' composer-running' : ''}`}>
        <div className="composer-input">
          <textarea
            ref={area}
            value={text}
            rows={1}
            spellCheck={false}
            placeholder="Message the capybara — / for commands, Enter to send"
            onChange={(event) => setText(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === 'Enter' && !event.shiftKey) {
                event.preventDefault()
                submit()
              }
              if (event.key === 'Tab' && !text) {
                event.preventDefault()
                setText('/')
              }
            }}
          />
        </div>

        <div className="composer-toolbar">
          <div className="toolbar-left">
            <input
              ref={picker}
              type="file"
              multiple
              hidden
              onChange={(event) => {
                void upload(event.target.files)
                event.target.value = ''
              }}
            />
            <button
              className="tool"
              type="button"
              title="Attach files"
              onClick={() => picker.current?.click()}
              disabled={uploading}
            >
              <Icon name={uploading ? 'refresh' : 'paperclip'} size={16} className={uploading ? 'pulse' : undefined} />
            </button>

            <button
              className={`tool tool-wide${menu === 'model' ? ' tool-on' : ''}`}
              type="button"
              onClick={() => setMenu(menu === 'model' ? null : 'model')}
              title="Model for this message"
            >
              <Icon name="spark" size={15} />
              <span>{modelLabel}</span>
              <Icon name="chevron" size={12} className="tool-caret" />
            </button>

            <button
              className={`tool tool-wide${menu === 'tools' ? ' tool-on' : ''}`}
              type="button"
              onClick={() => setMenu(menu === 'tools' ? null : 'tools')}
              title="Prompts from your add-ons"
            >
              <Icon name="layers" size={15} />
              <span>Tools</span>
            </button>

            <div className="tool-split">
              {MODES.map((mode) => (
                <button
                  key={mode.id}
                  className={`tool${delivery === mode.id ? ' tool-on' : ''}`}
                  type="button"
                  title={mode.hint}
                  onClick={() => setDelivery(mode.id)}
                >
                  <Icon name={mode.icon} size={15} />
                </button>
              ))}
            </div>
          </div>

          <div className="toolbar-right">
            {text.trim() ? (
              <span className="token-estimate" title="Rough token estimate for this message">
                ~{estimate} tok
              </span>
            ) : null}
            {running ? (
              <button className="stop-button" type="button" onClick={() => void interrupt()} title="Stop this run">
                <Icon name="stop" size={14} />
                Stop
              </button>
            ) : (
              <button
                className="send-button"
                type="button"
                onClick={submit}
                disabled={!text.trim() || sending}
                title="Send (Enter)"
              >
                <Icon name="send" size={16} />
              </button>
            )}
          </div>
        </div>

        {slash && COMMANDS.length ? (
          <div className="tool-menu">
            <div className="tool-menu-head">Commands</div>
            {COMMANDS.map((command) => (
              <button
                key={command.id}
                type="button"
                className="tool-menu-item"
                onClick={() => {
                  setText('')
                  command.run()
                }}
              >
                <span>/{command.id}</span>
                <span className="muted small">{command.label}</span>
              </button>
            ))}
          </div>
        ) : null}

        {menu === 'model' ? (
          <div className="tool-menu">
            <button
              type="button"
              className={`tool-menu-item${!modelId ? ' tool-menu-on' : ''}`}
              onClick={() => {
                setModelId('')
                setMenu(null)
              }}
            >
              <span>Auto{threadModel ? ` · ${threadModel}` : ''}</span>
              <span className="muted small">thread default</span>
            </button>
            {models.map((model) => (
              <button
                key={model.id}
                type="button"
                className={`tool-menu-item${modelId === model.id ? ' tool-menu-on' : ''}`}
                onClick={() => {
                  setModelId(model.id)
                  setMenu(null)
                }}
              >
                <span>{model.name}</span>
                <span className="muted small">{model.billing}</span>
              </button>
            ))}
          </div>
        ) : null}

        {menu === 'tools' ? (
          <div className="tool-menu">
            {prompts.length ? (
              prompts.map((addon) => (
                <button
                  key={addon.name}
                  type="button"
                  className="tool-menu-item"
                  onClick={() => {
                    window.dispatchEvent(
                      new CustomEvent('capy:insert-prompt', {
                        detail: `${addon.name}: ${addon.description}`,
                      }),
                    )
                    setMenu(null)
                  }}
                >
                  <span>{addon.name}</span>
                  <span className="muted small">{addon.kind}</span>
                </button>
              ))
            ) : (
              <div className="tool-menu-empty">
                <CapyFaceImg face="detective" size={30} />
                <span>No playbooks installed yet.</span>
              </div>
            )}
          </div>
        ) : null}
      </div>

      <div className="composer-foot">
        <MascotCompanion />
        <span className="muted small">
          {balance && !balance.unlimited && balance.remainingDollars !== null
            ? `${money(balance.remainingDollars)} credit left · ${delivery}`
            : `Enter to send · ${delivery}`}
        </span>
      </div>
    </div>
  )
}
