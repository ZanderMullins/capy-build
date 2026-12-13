'use client'

import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import Link from 'next/link'
import { usePathname, useRouter } from 'next/navigation'
import { useApp } from '@/lib/store'
import { creditsToDollars } from '@/lib/types'
import { money, relativeTime } from '@/lib/format'
import { CapyCmark, CapyMark } from './Brand'
import { Icon, type IconName } from './Icon'
import { CommandPalette } from './CommandPalette'
import { ShortcutSheet } from './ShortcutSheet'
import { Toasts } from './Toasts'
import { StatusPill } from './StatusPill'

const LEFT_KEY = 'capy-build:left-rail'
const RIGHT_KEY = 'capy-build:right-rail'
const TABS_KEY = 'capy-build:tabs'
const NONE: never[] = []

interface Tab {
  id: string
  title: string
}

export function Shell({ children }: { children: React.ReactNode }) {
  const [leftCollapsed, setLeftCollapsed] = useState(false)
  const [rightOpen, setRightOpen] = useState(true)
  const [sheetLeft, setSheetLeft] = useState(false)
  const [sheetRight, setSheetRight] = useState(false)
  const [palette, setPalette] = useState(false)
  const [shortcuts, setShortcuts] = useState(false)
  const [tabs, setTabs] = useState<Tab[]>([])
  const pathname = usePathname()
  const router = useRouter()

  useEffect(() => {
    setLeftCollapsed(window.localStorage.getItem(LEFT_KEY) === '1')
    setRightOpen(window.localStorage.getItem(RIGHT_KEY) !== '0')
    if (window.matchMedia('(max-width: 1200px)').matches) setRightOpen(false)
    try {
      const raw = window.sessionStorage.getItem(TABS_KEY)
      if (raw) setTabs(JSON.parse(raw) as Tab[])
    } catch {
      setTabs([])
    }
  }, [])

  const persistTabs = useCallback((next: Tab[]) => {
    setTabs(next)
    try {
      window.sessionStorage.setItem(TABS_KEY, JSON.stringify(next))
    } catch {
      /* session storage may be unavailable */
    }
  }, [])

  useEffect(() => {
    setSheetLeft(false)
    setSheetRight(false)
  }, [pathname])

  const toggleLeft = useCallback(() => {
    setLeftCollapsed((value) => {
      window.localStorage.setItem(LEFT_KEY, value ? '0' : '1')
      return !value
    })
  }, [])

  const toggleRight = useCallback(() => {
    if (window.matchMedia('(max-width: 1200px)').matches) {
      setSheetRight((value) => !value)
      return
    }
    setRightOpen((value) => {
      window.localStorage.setItem(RIGHT_KEY, value ? '0' : '1')
      return !value
    })
  }, [])

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement | null
      const typing =
        (target && /^(INPUT|TEXTAREA|SELECT)$/.test(target.tagName)) || Boolean(target?.isContentEditable)
      const mod = event.metaKey || event.ctrlKey

      if (mod && event.key.toLowerCase() === 'k') {
        event.preventDefault()
        setPalette(true)
        return
      }
      if (mod && event.key === '\\') {
        event.preventDefault()
        if (event.shiftKey) toggleRight()
        else toggleLeft()
        return
      }
      if (mod && /^[1-9]$/.test(event.key)) {
        const tab = tabs[Number(event.key) - 1]
        if (tab) {
          event.preventDefault()
          router.push(`/builds/${tab.id}`)
        }
        return
      }
      if (event.key === 'Escape') {
        if (palette || shortcuts || sheetLeft || sheetRight) {
          setPalette(false)
          setShortcuts(false)
          setSheetLeft(false)
          setSheetRight(false)
        } else {
          useApp.getState().toggleInspector(false)
        }
        return
      }
      if (typing || mod || event.altKey) return
      if (event.key === '?') {
        event.preventDefault()
        setShortcuts(true)
      }
      if (event.key === '/') {
        event.preventDefault()
        const composer = document.querySelector<HTMLTextAreaElement>('[data-composer]')
        if (composer) composer.focus()
        else window.dispatchEvent(new CustomEvent('capy:focus-composer'))
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [tabs, router, toggleLeft, toggleRight, palette, shortcuts, sheetLeft, sheetRight])

  return (
    <>
      <div className="shell" data-collapsed={leftCollapsed} data-right={rightOpen}>
        {sheetLeft ? <div className="scrim-sheet" onClick={() => setSheetLeft(false)} aria-hidden="true" /> : null}
        {sheetRight ? <div className="scrim-sheet" onClick={() => setSheetRight(false)} aria-hidden="true" /> : null}

        <TabStrip
          tabs={tabs}
          onTabs={persistTabs}
          leftCollapsed={leftCollapsed}
          rightOpen={rightOpen}
          onToggleLeft={toggleLeft}
          onToggleRight={toggleRight}
          onOpenLeftSheet={() => setSheetLeft(true)}
          onOpenRightSheet={() => setSheetRight(true)}
          onSearch={() => setPalette(true)}
        />

        <div className="workarea">
          <LeftRail collapsed={leftCollapsed} sheet={sheetLeft} onToggle={toggleLeft} onNavigate={() => setSheetLeft(false)} />
          <main className="centre">{children}</main>
          <RightRail open={rightOpen} sheet={sheetRight} onNavigate={() => setSheetRight(false)} />
        </div>
      </div>

      <CommandPalette open={palette} onClose={() => setPalette(false)} />
      <ShortcutSheet open={shortcuts} onClose={() => setShortcuts(false)} />
      <Toasts />
    </>
  )
}

/* ---------------- top band ---------------- */

function TabStrip({
  tabs,
  onTabs,
  leftCollapsed,
  rightOpen,
  onToggleLeft,
  onToggleRight,
  onOpenLeftSheet,
  onOpenRightSheet,
  onSearch,
}: {
  tabs: Tab[]
  onTabs: (tabs: Tab[]) => void
  leftCollapsed: boolean
  rightOpen: boolean
  onToggleLeft: () => void
  onToggleRight: () => void
  onOpenLeftSheet: () => void
  onOpenRightSheet: () => void
  onSearch: () => void
}) {
  const pathname = usePathname()
  const router = useRouter()
  const threads = useApp((state) => state.threads)
  const activeThreadId = useApp((state) => state.activeThreadId)
  const balance = useApp((state) => state.balance)
  const working = threads.filter((thread) => thread.status === 'working' && !thread.archived)
  const remaining = balance && !balance.unlimited && balance.remainingDollars !== null ? balance.remainingDollars : null
  const activeTitle = threads.find((thread) => thread.id === activeThreadId)?.title

  useEffect(() => {
    if (!activeThreadId) return
    onTabs(
      [...tabs.filter((tab) => tab.id !== activeThreadId), { id: activeThreadId, title: activeTitle ?? 'Build' }].slice(-9),
    )
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeThreadId, activeTitle])

  const close = (id: string) => {
    const next = tabs.filter((tab) => tab.id !== id)
    onTabs(next)
    if (pathname === `/builds/${id}`) router.push(next.length ? `/builds/${next[next.length - 1].id}` : '/builds')
  }

  return (
    <div className="tabstrip">
      <button className="rail-btn mobile-rail" type="button" onClick={onOpenLeftSheet} aria-label="Open conversations rail">
        <Icon name="menu" size={16} />
      </button>
      <button
        className="rail-btn rail-toggle-left"
        type="button"
        onClick={onToggleLeft}
        aria-label={leftCollapsed ? 'Expand conversations rail' : 'Collapse conversations rail'}
        title="Toggle conversations rail (⌘\)"
      >
        <Icon name="sidebar" size={15} />
      </button>

      <div className="tabs" role="tablist" aria-label="Open conversations">
        {tabs.map((tab) => (
          <div
            key={tab.id}
            className="tab"
            role="tab"
            aria-selected={pathname === `/builds/${tab.id}`}
            tabIndex={0}
            onClick={() => router.push(`/builds/${tab.id}`)}
            onKeyDown={(event) => {
              if (event.key === 'Enter' || event.key === ' ') {
                event.preventDefault()
                router.push(`/builds/${tab.id}`)
              }
            }}
          >
            <Icon name="layers" size={12} />
            <span className="tab-title">{tab.title}</span>
            <button
              className="tab-close"
              type="button"
              aria-label={`Close ${tab.title}`}
              onClick={(event) => {
                event.stopPropagation()
                close(tab.id)
              }}
            >
              <Icon name="x" size={10} />
            </button>
          </div>
        ))}
      </div>

      <OverflowMenu
        label="Open a conversation"
        icon="plus"
        items={[
          { label: 'New build', icon: 'hammer', run: () => router.push('/new') },
          ...threads
            .filter((thread) => !thread.archived)
            .slice(0, 8)
            .map((thread) => ({
              label: thread.title ?? 'Untitled build',
              icon: 'layers' as IconName,
              run: () => router.push(`/builds/${thread.id}`),
            })),
        ]}
      />

      <div className="tabstrip-right">
        {working.length ? (
          <Link className="chip chip-accent" href="/builds?filter=working" title="Running work">
            <span className="dot dot-live dot-pulse" />
            {working.length} running
          </Link>
        ) : null}
        <button className="rail-btn" type="button" onClick={onSearch} aria-label="Search" title="Search (⌘K)">
          <Icon name="search" size={15} />
        </button>
        <Link className="tb-credit" href="/armor" title="Credit remaining">
          <Icon name="coin" size={12} />
          {remaining !== null ? <strong>{money(remaining, 2)}</strong> : <strong>∞</strong>}
        </Link>
        <button
          className="rail-btn"
          type="button"
          aria-pressed={rightOpen}
          onClick={window.innerWidth <= 1200 ? onOpenRightSheet : onToggleRight}
          aria-label="Toggle workspace rail"
          title="Toggle workspace rail (⇧⌘\)"
        >
          <Icon name="sliders" size={15} />
        </button>
        <AccountButton />
      </div>
    </div>
  )
}

function OverflowMenu({
  label,
  icon,
  items,
}: {
  label: string
  icon: IconName
  items: Array<{ label: string; icon: IconName; run: () => void }>
}) {
  const [open, setOpen] = useState(false)
  const ref = useRef<HTMLDivElement>(null)
  useEffect(() => {
    if (!open) return undefined
    const onDown = (event: MouseEvent) => {
      if (!ref.current?.contains(event.target as Node)) setOpen(false)
    }
    window.addEventListener('mousedown', onDown)
    return () => window.removeEventListener('mousedown', onDown)
  }, [open])
  return (
    <div style={{ position: 'relative', flex: 'none' }} ref={ref}>
      <button className="rail-btn" type="button" aria-label={label} title={label} aria-expanded={open} onClick={() => setOpen((value) => !value)}>
        <Icon name={icon} size={15} />
      </button>
      {open ? (
        <div className="menu" style={{ left: 0, right: 'auto', minWidth: 220 }}>
          {items.map((item, index) => (
            <button
              key={`${item.label}-${index}`}
              className="menu-item"
              type="button"
              onClick={() => {
                setOpen(false)
                item.run()
              }}
            >
              <Icon name={item.icon} size={14} />
              <span className="truncate">{item.label}</span>
            </button>
          ))}
        </div>
      ) : null}
    </div>
  )
}

function AccountButton() {
  const logout = useApp((state) => state.logout)
  const localMode = useApp((state) => state.localMode)
  const session = useApp((state) => state.session)
  const router = useRouter()
  const [open, setOpen] = useState(false)
  return (
    <div style={{ position: 'relative' }}>
      <button
        className="rail-btn"
        type="button"
        aria-label="Account"
        aria-expanded={open}
        onClick={() => setOpen((value) => !value)}
      >
        <Icon name="dots" size={16} />
      </button>
      {open ? (
        <div className="menu" onMouseLeave={() => setOpen(false)}>
          <div className="menu-label">{localMode ? 'Local mode' : session.hint ? `Key …${session.hint}` : 'Signed in'}</div>
          {[
            { label: 'Settings', icon: 'settings' as IconName, href: '/settings' },
            { label: 'Usage & spend', icon: 'gauge' as IconName, href: '/armor' },
            { label: 'Appearance', icon: 'palette' as IconName, href: '/appearance' },
            { label: 'Shortcuts', icon: 'keyboard' as IconName, href: '#shortcuts' },
          ].map((item) => (
            <button
              key={item.label}
              className="menu-item"
              type="button"
              onClick={() => {
                setOpen(false)
                if (item.href === '#shortcuts') window.dispatchEvent(new KeyboardEvent('keydown', { key: '?' }))
                else router.push(item.href)
              }}
            >
              <Icon name={item.icon} size={14} />
              {item.label}
            </button>
          ))}
          <div className="menu-sep" />
          <button
            className="menu-item"
            type="button"
            onClick={async () => {
              setOpen(false)
              await logout()
              router.push('/login')
            }}
          >
            <Icon name="logout" size={14} />
            {localMode ? 'Leave local mode' : 'Sign out'}
          </button>
        </div>
      ) : null}
    </div>
  )
}

/* ---------------- left rail ---------------- */

function LeftRail({
  collapsed,
  sheet,
  onToggle,
  onNavigate,
}: {
  collapsed: boolean
  sheet: boolean
  onToggle: () => void
  onNavigate: () => void
}) {
  const pathname = usePathname()
  const router = useRouter()
  const threads = useApp((state) => state.threads)
  const captains = useApp((state) => state.captains)
  const localMode = useApp((state) => state.localMode)
  const pinned = useApp((state) => state.settings.pinnedThreadIds)

  const active = threads.filter((thread) => !thread.archived)
  const working = active.filter((thread) => thread.status === 'working')
  const recent = useMemo(() => {
    const sorted = [...active].sort((a, b) => {
      const pa = pinned.includes(a.id) ? 1 : 0
      const pb = pinned.includes(b.id) ? 1 : 0
      if (pa !== pb) return pb - pa
      if (a.status === 'working' && b.status !== 'working') return -1
      if (b.status === 'working' && a.status !== 'working') return 1
      return new Date(b.lastActivityAt ?? b.updatedAt).getTime() - new Date(a.lastActivityAt ?? a.updatedAt).getTime()
    })
    return sorted.slice(0, 9)
  }, [active, pinned])

  return (
    <aside className="rail-left" data-sheet={sheet} aria-label="Conversations">
      <div className="sb-head">
        <Link href="/home" className="brand-link" onClick={onNavigate} title="Capy Build">
          <CapyCmark size={24} />
          <span className="brand-lockup">
            <span className="brand-name">Capy Build</span>
            <span className="brand-sub">{localMode ? 'Local workspace' : 'Workspace'}</span>
          </span>
        </Link>
        <button
          className="btn-icon sb-collapse"
          type="button"
          onClick={onToggle}
          aria-label={collapsed ? 'Expand rail' : 'Collapse rail'}
          title="Collapse (⌘\)"
        >
          <Icon name="sidebar" size={15} />
        </button>
      </div>

      <div className="sb-nav">
        <section className="rail-sec">
          <div className="rail-sec-head">
            <span className="rail-sec-title">Captains</span>
            <span className="rail-sec-count">{captains.length}</span>
            <button className="rail-sec-act" type="button" title="New captain" aria-label="New captain" onClick={() => router.push('/captains')}>
              <Icon name="plus" size={12} />
            </button>
            <button className="rail-sec-act" type="button" title="Captain options" aria-label="Captain options" onClick={() => router.push('/captains')}>
              <Icon name="dots" size={12} />
            </button>
          </div>
          {(captains.length ? captains : []).slice(0, 3).map((captain: any) => (
            <button key={captain.id} className="rail-row" type="button" onClick={() => router.push('/captains')}>
              <span className="rail-glyph">
                <Icon name="users" size={11} />
              </span>
              <span className="rail-row-main">
                <span className="rail-row-title">{captain.title ?? captain.name ?? 'Captain'}</span>
                <span className="rail-row-sub">{captain.status === 'working' ? 'Running a crew' : 'Idle crew'}</span>
              </span>
              <span className="rail-row-time">{relativeTime(captain.lastActivityAt ?? captain.updatedAt)}</span>
            </button>
          ))}
          {!captains.length ? (
            <Link href="/captains" className="rail-row" onClick={onNavigate}>
              <span className="rail-glyph">
                <Icon name="users" size={11} />
              </span>
              <span className="rail-row-main">
                <span className="rail-row-title">No captains yet</span>
                <span className="rail-row-sub">A Captain runs a crew of builds</span>
              </span>
            </Link>
          ) : null}
        </section>

        <section className="rail-sec">
          <div className="rail-sec-head">
            <span className="rail-sec-title">Threads</span>
            <span className="rail-sec-count">{working.length ? `${working.length} live` : active.length}</span>
            <Link href="/new" className="rail-sec-act" title="New build" aria-label="New build" onClick={onNavigate}>
              <Icon name="plus" size={12} />
            </Link>
            <Link href="/builds" className="rail-sec-act" title="All builds" aria-label="All builds" onClick={onNavigate}>
              <Icon name="dots" size={12} />
            </Link>
          </div>
          {recent.map((thread) => {
            const href = `/builds/${thread.id}`
            const selected = pathname === href
            const note =
              thread.status === 'working'
                ? 'Working now'
                : thread.status === 'failed'
                  ? 'Failed — needs a look'
                  : thread.hasUnreads || thread.status === 'waiting'
                    ? 'Waiting on you'
                    : thread.lastModelId ?? 'idle'
            const warn = thread.status === 'failed' || thread.hasUnreads || thread.status === 'waiting'
            return (
              <Link key={thread.id} href={href} className="rail-row" aria-current={selected ? 'page' : undefined} onClick={onNavigate} title={thread.title ?? 'Untitled build'}>
                <span className="rail-glyph">
                  <Icon name={thread.status === 'working' ? 'bolt' : thread.status === 'failed' ? 'x' : 'layers'} size={11} />
                </span>
                <span className="rail-row-main">
                  <span className="rail-row-title">{thread.title ?? 'Untitled build'}</span>
                  <span className={`rail-row-sub${warn ? ' rail-row-sub-warn' : ''}`}>{note}</span>
                </span>
                <span className="rail-row-time">{relativeTime(thread.lastActivityAt ?? thread.updatedAt)}</span>
              </Link>
            )
          })}
          {!recent.length ? (
            <Link href="/new" className="rail-row" onClick={onNavigate}>
              <span className="rail-glyph">
                <Icon name="plus" size={11} />
              </span>
              <span className="rail-row-main">
                <span className="rail-row-title">Start your first build</span>
                <span className="rail-row-sub">Nothing in the workspace yet</span>
              </span>
            </Link>
          ) : null}
          <Link href="/builds" className="rail-nav-item" onClick={onNavigate}>
            <Icon name="arrow" size={14} />
            <span>All builds</span>
          </Link>
        </section>

        <section className="rail-sec">
          <div className="rail-sec-head">
            <span className="rail-sec-title">Go to</span>
          </div>
          {(
            [
              { href: '/home', label: 'Home', icon: 'home' },
              { href: '/projects', label: 'Projects', icon: 'folder' },
              { href: '/issues', label: 'Issues', icon: 'clipboard' },
              { href: '/docks', label: 'Machines', icon: 'server' },
              { href: '/automations', label: 'Automations', icon: 'clock' },
              { href: '/reviews', label: 'Reviews', icon: 'shield' },
              { href: '/models', label: 'Models', icon: 'spark' },
              { href: '/armor', label: 'Usage', icon: 'gauge' },
              { href: '/settings', label: 'Settings', icon: 'settings' },
            ] as Array<{ href: string; label: string; icon: IconName }>
          ).map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className="rail-nav-item"
              aria-current={pathname === item.href || pathname.startsWith(`${item.href}/`) ? 'page' : undefined}
              onClick={onNavigate}
              title={item.label}
            >
              <Icon name={item.icon} size={15} />
              <span>{item.label}</span>
            </Link>
          ))}
        </section>
      </div>

      <div className="sb-foot">
        <Link href="/new" className="btn btn-primary" style={{ width: '100%' }} onClick={onNavigate}>
          <Icon name="plus" size={15} />
          {collapsed ? '' : 'New build'}
        </Link>
      </div>
    </aside>
  )
}

/* ---------------- right rail ---------------- */

function RailSection({
  title,
  count,
  href,
  action,
  defaultOpen = true,
  children,
}: {
  title: string
  count?: ReactNode
  href?: string
  action?: ReactNode
  defaultOpen?: boolean
  children: ReactNode
}) {
  const [open, setOpen] = useState(defaultOpen)
  return (
    <section className="rail-sec">
      <div className="rail-sec-head">
        <button
          className="rail-sec-act"
          type="button"
          aria-expanded={open}
          aria-label={`${open ? 'Collapse' : 'Expand'} ${title}`}
          onClick={() => setOpen((value) => !value)}
        >
          <Icon name="chevron" size={11} style={{ transform: open ? 'rotate(90deg)' : 'none', transition: 'transform 120ms ease-out' }} />
        </button>
        {href ? (
          <Link href={href} className="rail-sec-title">
            {title}
          </Link>
        ) : (
          <span className="rail-sec-title">{title}</span>
        )}
        {count !== undefined ? <span className="rail-sec-count">{count}</span> : null}
        {action}
      </div>
      {open ? <div>{children}</div> : null}
    </section>
  )
}

function RightRail({ open, sheet, onNavigate }: { open: boolean; sheet: boolean; onNavigate: () => void }) {
  const router = useRouter()
  const threads = useApp((state) => state.threads)
  const projects = useApp((state) => state.projects)
  const issues = useApp((state) => state.issues)
  const automations = useApp((state) => state.automations)
  const models = useApp((state) => state.models)
  const balance = useApp((state) => state.balance)
  const activeThreadId = useApp((state) => state.activeThreadId)
  const feed = useApp((state) => (state.activeThreadId ? state.feeds[state.activeThreadId] : undefined))
  const subagents = useApp((state) => (state.activeThreadId ? state.subagents[state.activeThreadId] ?? NONE : NONE))
  const attachments = useApp((state) => (state.activeThreadId ? state.attachments[state.activeThreadId] ?? NONE : NONE))
  const thread = activeThreadId ? threads.find((item) => item.id === activeThreadId) : null
  const project = thread?.projectId ? projects.find((item) => item.id === thread.projectId) : null
  const openIssues = issues.filter((issue) => issue.state?.type !== 'closed')
  const running = threads.filter((item) => item.status === 'working' && !item.archived)
  const cost = creditsToDollars(thread?.usage?.totalCredits ?? 0)
  const repo = project?.repos?.[0]
  const repoName = repo?.fullName ?? repo?.name

  if (!open && !sheet) return <div className="rail-right" style={{ display: 'none' }} aria-hidden="true" />

  return (
    <aside className="rail-right" data-sheet={sheet} aria-label="Workspace">
      {thread ? (
        <div className="ctx">
          <div className="ctx-title">
            <StatusPill status={thread.status} showLabel={false} />
            <span className="truncate">{thread.title ?? 'Untitled build'}</span>
          </div>
          <dl className="ctx-grid">
            <dt>Machine</dt>
            <dd>{thread.lastModelId ? 'Cloud dock' : 'cloud default'}</dd>
            <dt>Cost so far</dt>
            <dd className="mono">{money(cost)}</dd>
            <dt>Project</dt>
            <dd>{project?.name ?? 'none'}</dd>
            <dt>Branch</dt>
            <dd className="mono">{repoName ? 'ui/rebuild' : '—'}</dd>
            <dt>Stream</dt>
            <dd>{feed?.connection ?? 'idle'}</dd>
            <dt>Artifacts</dt>
            <dd>
              {attachments.length} file{attachments.length === 1 ? '' : 's'} · {subagents.length} subagent{subagents.length === 1 ? '' : 's'}
            </dd>
          </dl>
          <span className="faint tiny">⌘\ hides this rail · ⇧⌘\ is this one</span>
        </div>
      ) : null}

      <RailSection title="Projects" count={projects.length} href="/projects">
        {projects.slice(0, 5).map((item) => (
          <button key={item.id} className="rail-nav-item" type="button" onClick={() => router.push('/projects')} style={{ width: '100%' }}>
            <Icon name="folder" size={14} />
            <span className="truncate">{item.name}</span>
            <span className="sb-count">{item.code}</span>
          </button>
        ))}
        {!projects.length ? <div className="rail-row-sub" style={{ padding: '4px 8px' }}>No projects on this key.</div> : null}
      </RailSection>

      <RailSection title="Issues" count={openIssues.length} href="/issues">
        {openIssues.slice(0, 5).map((issue) => (
          <Link key={issue.id} href={`/issues/${issue.code}`} className="rail-nav-item" onClick={onNavigate} title={issue.title}>
            <Icon name="clipboard" size={14} />
            <span className="truncate">{issue.title}</span>
          </Link>
        ))}
        {!openIssues.length ? <div className="rail-row-sub" style={{ padding: '4px 8px' }}>No open issues.</div> : null}
      </RailSection>

      <RailSection title="Machines" count={running.length ? `${running.length} busy` : 'idle'} href="/docks">
        <Link href="/docks" className="rail-nav-item" onClick={onNavigate}>
          <Icon name="server" size={14} />
          <span className="truncate">Cloud machines</span>
          <span className="sb-count">{running.length}</span>
        </Link>
        <Link href="/docks" className="rail-nav-item" onClick={onNavigate}>
          <Icon name="cpu" size={14} />
          <span className="truncate">This device</span>
        </Link>
      </RailSection>

      <RailSection title="Automations" count={automations.length} href="/automations" defaultOpen={false}>
        {automations.slice(0, 4).map((automation) => (
          <Link key={automation.id} href="/automations" className="rail-nav-item" onClick={onNavigate}>
            <Icon name="clock" size={14} />
            <span className="truncate">{automation.name}</span>
          </Link>
        ))}
        {!automations.length ? <div className="rail-row-sub" style={{ padding: '4px 8px' }}>Nothing scheduled.</div> : null}
      </RailSection>

      <RailSection title="Reviews" count={undefined} href="/reviews" defaultOpen={false}>
        <Link href="/reviews" className="rail-nav-item" onClick={onNavigate}>
          <Icon name="shield" size={14} />
          <span>Review queue</span>
        </Link>
      </RailSection>

      <RailSection title="Models" count={models.length} href="/models" defaultOpen={false}>
        {models.slice(0, 4).map((model) => (
          <Link key={model.id} href="/models" className="rail-nav-item" onClick={onNavigate}>
            <Icon name="spark" size={14} />
            <span className="truncate">{model.name}</span>
          </Link>
        ))}
      </RailSection>

      <RailSection title="Usage & credit" href="/armor" defaultOpen={false}>
        <Link href="/armor" className="rail-nav-item" onClick={onNavigate}>
          <Icon name="gauge" size={14} />
          <span className="truncate">
            {balance && !balance.unlimited && balance.remainingDollars !== null ? `${money(balance.remainingDollars)} left` : 'Unlimited'}
          </span>
        </Link>
      </RailSection>

      <RailSection title="Settings" href="/settings" defaultOpen={false}>
        <Link href="/settings" className="rail-nav-item" onClick={onNavigate}>
          <Icon name="settings" size={14} />
          <span>Preferences</span>
        </Link>
        <Link href="/appearance" className="rail-nav-item" onClick={onNavigate}>
          <Icon name="palette" size={14} />
          <span>Appearance</span>
        </Link>
        <Link href="/addons" className="rail-nav-item" onClick={onNavigate}>
          <Icon name="grid" size={14} />
          <span>Add-ons</span>
        </Link>
      </RailSection>
    </aside>
  )
}
