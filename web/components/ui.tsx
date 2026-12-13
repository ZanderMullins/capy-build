'use client'

import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react'
import { Icon, type IconName } from './Icon'
import { CapyMascot } from './Brand'

export function Page({ children, wide = false }: { children: ReactNode; wide?: boolean }) {
  return (
    <div className="page">
      <div className={`page-inner${wide ? ' wide' : ''}`}>{children}</div>
    </div>
  )
}

export function PageHead({
  title,
  sub,
  actions,
  meta,
}: {
  title: string
  sub?: string
  actions?: ReactNode
  meta?: ReactNode
}) {
  return (
    <header className="page-head">
      <div className="page-title">
        <div className="row" style={{ gap: 10 }}>
          <h1>{title}</h1>
          {meta}
        </div>
        {sub ? <p className="page-sub">{sub}</p> : null}
      </div>
      {actions ? <div className="page-actions">{actions}</div> : null}
    </header>
  )
}

export function EmptyState({
  title,
  body,
  action,
  mascot = false,
  icon = 'inbox',
}: {
  title: string
  body?: string
  action?: ReactNode
  mascot?: boolean
  icon?: IconName
}) {
  return (
    <div className="empty">
      <span className="empty-mark" aria-hidden="true">
        {mascot ? <CapyMascot size={40} /> : <Icon name={icon} size={26} />}
      </span>
      <h3>{title}</h3>
      {body ? <p>{body}</p> : null}
      {action}
    </div>
  )
}

export function Menu({
  label,
  icon,
  children,
  align = 'right',
}: {
  label: string
  icon?: IconName
  children: (close: () => void) => ReactNode
  align?: 'left' | 'right'
}) {
  const [open, setOpen] = useState(false)
  const ref = useRef<HTMLDivElement>(null)
  const close = useCallback(() => setOpen(false), [])

  useEffect(() => {
    if (!open) return undefined
    const onDown = (event: MouseEvent) => {
      if (!ref.current?.contains(event.target as Node)) setOpen(false)
    }
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setOpen(false)
    }
    window.addEventListener('mousedown', onDown)
    window.addEventListener('keydown', onKey)
    return () => {
      window.removeEventListener('mousedown', onDown)
      window.removeEventListener('keydown', onKey)
    }
  }, [open])

  return (
    <div className="menu-anchor" ref={ref}>
      <button
        className="btn-icon"
        type="button"
        aria-haspopup="menu"
        aria-expanded={open}
        aria-label={label}
        title={label}
        onClick={() => setOpen((value) => !value)}
      >
        <Icon name={icon ?? 'dots'} size={16} />
      </button>
      {open ? (
        <div className="menu" role="menu" style={align === 'left' ? { left: 0, right: 'auto' } : undefined}>
          {children(close)}
        </div>
      ) : null}
    </div>
  )
}

export function Segmented<T extends string>({
  value,
  options,
  onChange,
  label,
}: {
  value: T
  options: Array<{ id: T; label: string; count?: number }>
  onChange: (id: T) => void
  label: string
}) {
  return (
    <div className="seg" role="group" aria-label={label}>
      {options.map((option) => (
        <button
          key={option.id}
          type="button"
          aria-pressed={value === option.id}
          onClick={() => onChange(option.id)}
        >
          {option.label}
          {option.count !== undefined ? <span className="faint"> {option.count}</span> : null}
        </button>
      ))}
    </div>
  )
}

export function SearchBox({
  value,
  onChange,
  placeholder,
  autoFocus = false,
}: {
  value: string
  onChange: (value: string) => void
  placeholder: string
  autoFocus?: boolean
}) {
  return (
    <label className="search-input">
      <Icon name="search" size={13} />
      <input
        value={value}
        onChange={(event) => onChange(event.target.value)}
        placeholder={placeholder}
        spellCheck={false}
        autoFocus={autoFocus}
        aria-label={placeholder}
      />
      {value ? (
        <button type="button" className="btn-icon" style={{ width: 18, height: 18 }} aria-label="Clear" onClick={() => onChange('')}>
          <Icon name="x" size={11} />
        </button>
      ) : null}
    </label>
  )
}

/**
 * j/k (and arrows) move a cursor through a list, Enter opens, Home/End jump.
 * While a text field has focus the keys are left alone so typing still works.
 */
export function useListKeys(count: number, onOpen: (index: number) => void) {
  const [index, setIndex] = useState(-1)

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement | null
      if (target && /^(INPUT|TEXTAREA|SELECT)$/.test(target.tagName)) return
      if (target?.isContentEditable) return
      if (event.metaKey || event.ctrlKey || event.altKey) return
      if (count === 0) return

      if (event.key === 'j' || event.key === 'ArrowDown') {
        event.preventDefault()
        setIndex((current) => Math.min(count - 1, current + 1 < 0 ? 0 : current + 1))
      } else if (event.key === 'k' || event.key === 'ArrowUp') {
        event.preventDefault()
        setIndex((current) => Math.max(0, current - 1))
      } else if (event.key === 'Enter' && index >= 0) {
        event.preventDefault()
        onOpen(index)
      } else if (event.key === 'Home') {
        setIndex(0)
      } else if (event.key === 'End') {
        setIndex(count - 1)
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [count, index, onOpen])

  useEffect(() => {
    if (index < 0) return
    const node = document.querySelector<HTMLElement>(`[data-list-index="${index}"]`)
    node?.scrollIntoView({ block: 'nearest' })
  }, [index])

  return { activeIndex: index, setActiveIndex: setIndex }
}

export function CopyButton({ text, label = 'Copy' }: { text: string; label?: string }) {
  const [copied, setCopied] = useState(false)
  return (
    <button
      type="button"
      className="code-copy"
      onClick={async () => {
        try {
          await navigator.clipboard.writeText(text)
          setCopied(true)
          setTimeout(() => setCopied(false), 1400)
        } catch {
          setCopied(false)
        }
      }}
    >
      <Icon name={copied ? 'check' : 'copy'} size={11} />
      {copied ? 'Copied' : label}
    </button>
  )
}
