'use client'

import { useEffect, useMemo, useRef, useState } from 'react'
import { useRouter } from 'next/navigation'
import { useApp, type View } from '@/lib/store'
import { RECIPES } from '@/lib/templates'
import { ACCENTS, THEMES } from '@/lib/themes'

const VIEWS: Array<{ view: View; label: string }> = [
  { view: 'home', label: 'Go home' },
  { view: 'builds', label: 'Go to builds' },
  { view: 'new', label: 'Start a new build' },
  { view: 'projects', label: 'Open projects' },
  { view: 'automations', label: 'Open automations' },
  { view: 'addons', label: 'Browse add-ons' },
  { view: 'models', label: 'Browse models' },
  { view: 'docks', label: 'Open machines' },
  { view: 'armor', label: 'Open token armor' },
  { view: 'appearance', label: 'Open appearance' },
  { view: 'settings', label: 'Open settings' },
]

export function Palette({ open, onClose }: { open: boolean; onClose: () => void }) {
  const router = useRouter()
  const threads = useApp((state) => state.threads)
  const setTheme = useApp((state) => state.setTheme)
  const setAccent = useApp((state) => state.setAccent)
  const registry = useApp((state) => state.registry)
  const [query, setQuery] = useState('')
  const [index, setIndex] = useState(0)
  const input = useRef<HTMLInputElement>(null)

  const commands = useMemo(() => {
    const list: Array<{ id: string; label: string; hint: string; run: () => void }> = []
    for (const entry of VIEWS) {
      list.push({ id: `view-${entry.view}`, label: entry.label, hint: 'Navigate', run: () => router.push(`/${entry.view}`) })
    }
    for (const recipe of RECIPES) {
      list.push({
        id: `recipe-${recipe.id}`,
        label: `New ${recipe.name.toLowerCase()} build`,
        hint: 'Recipe',
        run: () => {
          window.dispatchEvent(new CustomEvent('capy:pick-recipe', { detail: recipe.id }))
          router.push('/new')
        },
      })
    }
    for (const theme of THEMES) {
      list.push({ id: `theme-${theme.id}`, label: `Theme: ${theme.label}`, hint: 'Appearance', run: () => setTheme(theme.id) })
    }
    for (const accent of ACCENTS) {
      list.push({ id: `accent-${accent.id}`, label: `Accent: ${accent.label}`, hint: 'Appearance', run: () => setAccent(accent.id) })
    }
    for (const addon of registry) {
      list.push({
        id: `addon-${addon.name}`,
        label: addon.name,
        hint: addon.kind,
        run: () => router.push('/addons'),
      })
    }
    for (const thread of threads.slice(0, 12)) {
      list.push({
        id: `thread-${thread.id}`,
        label: `Open: ${thread.title ?? thread.id}`,
        hint: 'Recent build',
        run: () => router.push(`/builds/${thread.id}`),
      })
    }
    return list
  }, [threads, registry, router, setTheme, setAccent])

  const filtered = useMemo(() => {
    const needle = query.trim().toLowerCase()
    if (!needle) return commands
    return commands.filter((command) => command.label.toLowerCase().includes(needle) || command.hint.includes(needle))
  }, [commands, query])

  useEffect(() => {
    if (!open) return
    setQuery('')
    setIndex(0)
    const timer = setTimeout(() => input.current?.focus(), 10)
    return () => clearTimeout(timer)
  }, [open])

  if (!open) return null

  const choose = (command: { run: () => void } | undefined) => {
    if (!command) return
    onClose()
    command.run()
  }

  return (
    <div className="palette-backdrop" onClick={onClose}>
      <div className="palette" onClick={(event) => event.stopPropagation()}>
        <input
          ref={input}
          className="palette-input"
          value={query}
          placeholder="Search builds, recipes, themes, add-ons…"
          onChange={(event) => {
            setQuery(event.target.value)
            setIndex(0)
          }}
          onKeyDown={(event) => {
            if (event.key === 'Escape') onClose()
            if (event.key === 'ArrowDown') {
              event.preventDefault()
              setIndex((current) => Math.min(current + 1, filtered.length - 1))
            }
            if (event.key === 'ArrowUp') {
              event.preventDefault()
              setIndex((current) => Math.max(current - 1, 0))
            }
            if (event.key === 'Enter') choose(filtered[index])
          }}
        />
        <div className="palette-list">
          {filtered.slice(0, 40).map((command, position) => (
            <button
              key={command.id}
              type="button"
              className={`palette-item${position === index ? ' palette-item-on' : ''}`}
              onMouseEnter={() => setIndex(position)}
              onClick={() => choose(command)}
            >
              <span>{command.label}</span>
              <span className="palette-hint">{command.hint}</span>
            </button>
          ))}
          {!filtered.length ? <div className="palette-empty">No matching command.</div> : null}
        </div>
        <div className="palette-foot">
          <span>
            <kbd>↑</kbd> <kbd>↓</kbd> move
          </span>
          <span>
            <kbd>↵</kbd> run
          </span>
          <span>
            <kbd>esc</kbd> close
          </span>
          <span style={{ marginLeft: 'auto' }}>{filtered.length} commands</span>
        </div>
      </div>
    </div>
  )
}
