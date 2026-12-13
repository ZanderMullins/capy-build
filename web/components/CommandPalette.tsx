'use client'

import { useEffect, useMemo, useRef, useState } from 'react'
import { useRouter } from 'next/navigation'
import { useApp } from '@/lib/store'
import { Icon, type IconName } from './Icon'

interface Item {
  id: string
  group: string
  label: string
  hint?: string
  icon: IconName
  run: () => void
}

export function CommandPalette({ open, onClose }: { open: boolean; onClose: () => void }) {
  const router = useRouter()
  const threads = useApp((state) => state.threads)
  const projects = useApp((state) => state.projects)
  const issues = useApp((state) => state.issues)
  const setTheme = useApp((state) => state.setTheme)
  const settings = useApp((state) => state.settings)
  const [query, setQuery] = useState('')
  const [index, setIndex] = useState(0)
  const input = useRef<HTMLInputElement>(null)

  useEffect(() => {
    if (!open) return undefined
    setQuery('')
    setIndex(0)
    const timer = setTimeout(() => input.current?.focus(), 20)
    return () => clearTimeout(timer)
  }, [open])

  const items = useMemo<Item[]>(() => {
    const go = (href: string) => () => router.push(href)
    const list: Item[] = [
      { id: 'a-new', group: 'Actions', label: 'New build', hint: 'Start a thread', icon: 'plus', run: go('/new') },
      { id: 'a-issue', group: 'Actions', label: 'New issue', hint: 'Track work', icon: 'clipboard', run: go('/issues?new=1') },
      { id: 'a-review', group: 'Actions', label: 'Start a review', icon: 'shield', run: go('/reviews') },
      { id: 'a-usage', group: 'Actions', label: 'Open usage & spend', icon: 'gauge', run: go('/armor') },
      { id: 'a-settings', group: 'Actions', label: 'Open settings', hint: '⌘,', icon: 'settings', run: go('/settings') },
      { id: 'a-shortcuts', group: 'Actions', label: 'Keyboard shortcuts', hint: '?', icon: 'keyboard', run: () => undefined },
      {
        id: 'a-theme',
        group: 'Actions',
        label: `Switch to ${settings.themeId === 'daylight' ? 'dark' : 'light'} theme`,
        icon: 'palette',
        run: () => setTheme(settings.themeId === 'daylight' ? 'graphite' : 'daylight'),
      },
    ]
    for (const thread of threads.filter((item) => !item.archived).slice(0, 25)) {
      list.push({
        id: `t-${thread.id}`,
        group: 'Builds',
        label: thread.title ?? 'Untitled build',
        hint: thread.status,
        icon: 'layers',
        run: go(`/builds/${thread.id}`),
      })
    }
    for (const project of projects) {
      list.push({ id: `p-${project.id}`, group: 'Projects', label: project.name, hint: project.code, icon: 'folder', run: go('/projects') })
    }
    for (const issue of issues.slice(0, 25)) {
      list.push({ id: `i-${issue.code}`, group: 'Issues', label: issue.title, hint: issue.code, icon: 'clipboard', run: go(`/issues/${issue.code}`) })
    }
    return list
  }, [threads, projects, issues, router, setTheme, settings.themeId])

  const filtered = useMemo(() => {
    const needle = query.trim().toLowerCase()
    if (!needle) return items
    return items.filter(
      (item) =>
        item.label.toLowerCase().includes(needle) ||
        (item.hint ?? '').toLowerCase().includes(needle) ||
        item.group.toLowerCase().includes(needle),
    )
  }, [items, query])

  useEffect(() => {
    if (index > filtered.length - 1) setIndex(Math.max(0, filtered.length - 1))
  }, [filtered.length, index])

  if (!open) return null

  const choose = (item: Item | undefined) => {
    if (!item) return
    onClose()
    item.run()
  }

  let lastGroup = ''
  return (
    <div className="overlay" onMouseDown={onClose}>
      <div
        className="palette"
        role="dialog"
        aria-modal="true"
        aria-label="Command palette"
        onMouseDown={(event) => event.stopPropagation()}
      >
        <div className="palette-search">
          <Icon name="search" size={16} />
          <input
            ref={input}
            value={query}
            placeholder="Search builds, issues, projects, actions…"
            spellCheck={false}
            aria-label="Search commands"
            onChange={(event) => {
              setQuery(event.target.value)
              setIndex(0)
            }}
            onKeyDown={(event) => {
              if (event.key === 'ArrowDown') {
                event.preventDefault()
                setIndex((current) => Math.min(current + 1, filtered.length - 1))
              } else if (event.key === 'ArrowUp') {
                event.preventDefault()
                setIndex((current) => Math.max(current - 1, 0))
              } else if (event.key === 'Enter') {
                event.preventDefault()
                choose(filtered[index])
              } else if (event.key === 'Escape') {
                event.preventDefault()
                onClose()
              }
            }}
          />
          <kbd>esc</kbd>
        </div>
        <div className="palette-list">
          {filtered.slice(0, 60).map((item, position) => {
            const header = item.group !== lastGroup ? item.group : null
            lastGroup = item.group
            return (
              <div key={item.id}>
                {header ? <div className="palette-group">{header}</div> : null}
                <button
                  type="button"
                  className="palette-item"
                  data-on={position === index}
                  onMouseMove={() => setIndex(position)}
                  onClick={() => choose(item)}
                >
                  <Icon name={item.icon} size={14} />
                  <span className="truncate">{item.label}</span>
                  {item.hint ? <span className="pi-hint">{item.hint}</span> : null}
                </button>
              </div>
            )
          })}
          {!filtered.length ? <div className="inline-empty">No matches for “{query}”.</div> : null}
        </div>
        <div className="palette-foot">
          <span>
            <kbd>↑</kbd> <kbd>↓</kbd> move
          </span>
          <span>
            <kbd>↵</kbd> open
          </span>
          <span style={{ marginLeft: 'auto' }}>{filtered.length} results</span>
        </div>
      </div>
    </div>
  )
}
