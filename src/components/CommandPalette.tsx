import { useEffect, useMemo, useRef, useState } from 'react'
import { RECIPES } from '../lib/templates'
import { useStore, type View } from '../lib/store'

interface Command {
  id: string
  label: string
  hint: string
  run: () => void
}

export function CommandPalette() {
  const open = useStore((state) => state.paletteOpen)
  const setPalette = useStore((state) => state.setPalette)
  const setView = useStore((state) => state.setView)
  const setTheme = useStore((state) => state.setTheme)
  const themes = useStore((state) => state.themes)
  const uiAddons = useStore((state) => state.uiAddons)
  const threads = useStore((state) => state.threads)
  const openThread = useStore((state) => state.openThread)
  const [query, setQuery] = useState('')
  const [index, setIndex] = useState(0)
  const input = useRef<HTMLInputElement>(null)

  const commands = useMemo<Command[]>(() => {
    const nav: Array<{ view: View; label: string }> = [
      { view: 'threads', label: 'Go to builds' },
      { view: 'new', label: 'Start a new build' },
      { view: 'registry', label: 'Browse add-ons' },
      { view: 'armor', label: 'Open token armor' },
      { view: 'appearance', label: 'Open appearance' },
      { view: 'settings', label: 'Open settings' },
    ]
    const list: Command[] = nav.map((item) => ({
      id: `nav-${item.view}`,
      label: item.label,
      hint: 'Navigate',
      run: () => setView(item.view),
    }))

    for (const recipe of RECIPES) {
      list.push({
        id: `recipe-${recipe.id}`,
        label: `New ${recipe.name.toLowerCase()} build`,
        hint: 'Recipe',
        run: () => {
          setView('new')
          window.dispatchEvent(new CustomEvent('capy:pick-recipe', { detail: recipe.id }))
        },
      })
    }

    for (const theme of themes) {
      list.push({
        id: `theme-${theme.id}`,
        label: `Theme: ${theme.label}`,
        hint: 'Appearance',
        run: () => void setTheme(theme.id),
      })
    }

    for (const addon of uiAddons) {
      for (const command of addon.ui?.palettes ?? []) {
        list.push({
          id: `addon-${addon.name}-${command.id}`,
          label: command.label,
          hint: addon.name,
          run: () => {
            const action = command.action
            if (action.kind === 'navigate') setView(action.view as View)
            else if (action.kind === 'new-build') setView('new')
            else if (action.kind === 'toggle-theme') {
              const next = themes[(themes.findIndex((theme) => theme.id === useStore.getState().settings.themeId) + 1) % themes.length]
              void setTheme(next.id)
            } else if (action.kind === 'open-url') void window.capy?.app.openExternal(action.url)
            else if (action.kind === 'insert-prompt') {
              window.dispatchEvent(new CustomEvent('capy:insert-prompt', { detail: action.text }))
            }
          },
        })
      }
    }

    for (const thread of threads.slice(0, 12)) {
      list.push({
        id: `thread-${thread.id}`,
        label: `Open: ${thread.title ?? thread.id}`,
        hint: 'Recent build',
        run: () => void openThread(thread.id),
      })
    }
    return list
  }, [themes, uiAddons, threads, setView, setTheme, openThread])

  const filtered = useMemo(() => {
    const needle = query.trim().toLowerCase()
    if (!needle) return commands
    return commands.filter(
      (command) =>
        command.label.toLowerCase().includes(needle) || command.hint.toLowerCase().includes(needle),
    )
  }, [commands, query])

  useEffect(() => {
    if (open) {
      setQuery('')
      setIndex(0)
      const timer = setTimeout(() => input.current?.focus(), 10)
      return () => clearTimeout(timer)
    }
    return undefined
  }, [open])

  if (!open) return null

  const choose = (command: Command | undefined) => {
    if (!command) return
    setPalette(false)
    command.run()
  }

  return (
    <div className="palette-backdrop" onClick={() => setPalette(false)}>
      <div className="palette" onClick={(event) => event.stopPropagation()}>
        <input
          ref={input}
          className="palette-input"
          value={query}
          placeholder="Search builds, recipes, themes, add-on commands…"
          onChange={(event) => {
            setQuery(event.target.value)
            setIndex(0)
          }}
          onKeyDown={(event) => {
            if (event.key === 'Escape') setPalette(false)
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
