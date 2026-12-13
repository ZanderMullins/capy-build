'use client'

import { useEffect, useRef, useState } from 'react'
import { useRouter } from 'next/navigation'
import { useApp } from '@/lib/store'
import { Icon } from './Icon'
import { CapyFaceImg } from './Brand'

const EXAMPLES = [
  'Fix the failing test in this repository and open a PR',
  'Build a landing page for my new product',
  'Audit the last commit for security problems',
  'Write the docs I keep putting off',
  'Add dark mode to the settings screen',
]

const CHIPS = ['Fix a bug', 'Review my PR', 'Write tests', 'Explain this repo']

export function CommandBar({ autoFocus = false, compact = false }: { autoFocus?: boolean; compact?: boolean }) {
  const router = useRouter()
  const quickStart = useApp((state) => state.quickStart)
  const models = useApp((state) => state.models)
  const settings = useApp((state) => state.settings)
  const [text, setText] = useState('')
  const [modelId, setModelId] = useState('')
  const [pickerOpen, setPickerOpen] = useState(false)
  const [busy, setBusy] = useState(false)
  const [example, setExample] = useState(EXAMPLES[0])
  const box = useRef<HTMLTextAreaElement>(null)

  useEffect(() => {
    if (autoFocus) box.current?.focus()
    const timer = setInterval(() => setExample(EXAMPLES[Math.floor(Math.random() * EXAMPLES.length)]), 5200)
    return () => clearInterval(timer)
  }, [autoFocus])

  useEffect(() => {
    const prefill = (event: Event) => {
      setText((event as CustomEvent<string>).detail)
      box.current?.focus()
    }
    window.addEventListener('capy:prefill', prefill)
    return () => window.removeEventListener('capy:prefill', prefill)
  }, [])

  useEffect(() => {
    if (!pickerOpen) return undefined
    const close = () => setPickerOpen(false)
    window.addEventListener('pointerdown', close)
    return () => window.removeEventListener('pointerdown', close)
  }, [pickerOpen])

  const start = async () => {
    if (!text.trim() || busy) return
    setBusy(true)
    const id = await quickStart(text)
    setBusy(false)
    if (id) {
      setText('')
      router.push(`/builds/${id}`)
    }
  }

  const chosen = models.find((model) => model.id === (modelId || settings.defaultModelId))

  return (
    <div className={`command command-fur${compact ? ' command-compact' : ''}${busy ? ' command-busy' : ''}${text ? ' command-hot' : ''}`}>
      <div className="command-face">
        <span className="command-face-ring" />
        <CapyFaceImg face="captain" size={compact ? 26 : 38} />
      </div>

      <textarea
        ref={box}
        rows={1}
        value={text}
        placeholder={example}
        aria-label="Tell the capybaras what to build"
        onChange={(event) => setText(event.target.value)}
        onKeyDown={(event) => {
          if (event.key === 'Enter' && !event.shiftKey) {
            event.preventDefault()
            void start()
          }
          if (event.key === '/' && !text) {
            event.preventDefault()
            window.dispatchEvent(new KeyboardEvent('keydown', { key: 'k', metaKey: true }))
          }
        }}
      />

      <div className="command-right">
        <div className="command-model-wrap">
          <button
            className="command-auto"
            type="button"
            title={modelId ? chosen?.name : 'Capy picks the model and tools for each task'}
            aria-expanded={pickerOpen}
            onPointerDown={(event) => event.stopPropagation()}
            onClick={() => setPickerOpen((open) => !open)}
          >
            <span className="auto-dot" />
            {modelId ? chosen?.name ?? 'Auto' : 'Auto'}
            <Icon name="chevron" size={11} />
          </button>
          {pickerOpen ? (
            <div className="command-models" onPointerDown={(event) => event.stopPropagation()}>
              <button
                className={`command-model-row${modelId ? '' : ' is-on'}`}
                type="button"
                onClick={() => {
                  setModelId('')
                  setPickerOpen(false)
                }}
              >
                <span className="auto-dot" />
                <span>
                  <strong>Auto</strong>
                  <em>Capy picks per task</em>
                </span>
              </button>
              {models.map((model) => (
                <button
                  key={model.id}
                  className={`command-model-row${modelId === model.id ? ' is-on' : ''}`}
                  type="button"
                  onClick={() => {
                    setModelId(model.id)
                    setPickerOpen(false)
                  }}
                >
                  <Icon name="spark" size={12} />
                  <span>
                    <strong>{model.name}</strong>
                    <em>{[model.billing, model.fast ? 'fast' : null, model.pro ? 'pro' : null].filter(Boolean).join(' · ')}</em>
                  </span>
                </button>
              ))}
            </div>
          ) : null}
        </div>

        <button className="command-go" type="button" onClick={start} disabled={!text.trim() || busy} aria-label="Start building">
          <Icon name={busy ? 'refresh' : 'arrow'} size={16} className={busy ? 'spin' : undefined} />
        </button>
      </div>
    </div>
  )
}

export function CommandChips() {
  return (
    <div className="command-chips">
      {CHIPS.map((chip) => (
        <button
          key={chip}
          className="command-chip"
          type="button"
          onClick={() => window.dispatchEvent(new CustomEvent('capy:prefill', { detail: `${chip}: ` }))}
        >
          {chip}
        </button>
      ))}
      <span className="command-hint">
        <kbd>↵</kbd> starts · <kbd>⌘K</kbd> anything
      </span>
    </div>
  )
}
