import { useMemo, useState } from 'react'
import type { Thread } from '@shared/types'
import { creditsToDollars } from '../lib/feed'
import { money, relativeTime } from '../lib/format'
import { useStore, type View } from '../lib/store'
import { Icon } from '../components/Icon'
import { StatusPill } from '../components/StatusPill'

const NAV: Array<{ id: View; label: string; icon: string }> = [
  { id: 'threads', label: 'Builds', icon: 'layers' },
  { id: 'new', label: 'New build', icon: 'plus' },
  { id: 'projects', label: 'Projects', icon: 'cube' },
  { id: 'automations', label: 'Automations', icon: 'clock' },
  { id: 'registry', label: 'Add-ons', icon: 'grid' },
  { id: 'armor', label: 'Token armor', icon: 'gauge' },
  { id: 'appearance', label: 'Appearance', icon: 'palette' },
  { id: 'settings', label: 'Settings', icon: 'settings' },
]

const FILTERS: Array<{ id: 'all' | 'working' | 'needs-you'; label: string }> = [
  { id: 'all', label: 'All' },
  { id: 'working', label: 'Working' },
  { id: 'needs-you', label: 'Needs you' },
]

export function Rail() {
  const view = useStore((state) => state.view)
  const setView = useStore((state) => state.setView)
  const balance = useStore((state) => state.balance)

  return (
    <nav className="rail">
      <div className="rail-logo" title="Capy Build">
        ⌘
      </div>
      {NAV.map((item) => (
        <button
          key={item.id}
          className={`rail-item${view === item.id ? ' rail-on' : ''}`}
          onClick={() => setView(item.id)}
          title={item.label}
          type="button"
        >
          <Icon name={item.icon} size={19} />
        </button>
      ))}
      <div className="rail-spacer" />
      {balance && !balance.unlimited && balance.remainingDollars !== null ? (
        <button className="rail-balance" onClick={() => setView('armor')} title="Remaining credit">
          {money(balance.remainingDollars, 0)}
        </button>
      ) : null}
    </nav>
  )
}

function ThreadRow({ thread, active, pinned }: { thread: Thread; active: boolean; pinned: boolean }) {
  const openThread = useStore((state) => state.openThread)
  const togglePin = useStore((state) => state.togglePin)
  const cost = creditsToDollars(thread.usage?.totalCredits ?? 0)

  return (
    <div
      className={`thread-row${active ? ' thread-row-on' : ''}`}
      onClick={() => void openThread(thread.id)}
      role="button"
      tabIndex={0}
      onKeyDown={(event) => {
        if (event.key === 'Enter') void openThread(thread.id)
      }}
    >
      <div className="thread-row-top">
        <span className="thread-title">{thread.title ?? 'Untitled build'}</span>
        {thread.archived ? null : <StatusPill status={thread.status} small />}
      </div>
      <div className="thread-row-meta">
        <span>{relativeTime(thread.lastActivityAt ?? thread.updatedAt)}</span>
        <span className="dot-sep">·</span>
        <span className="mono-cost">{cost > 0 ? money(cost) : '—'}</span>
        {thread.crewCount ? (
          <>
            <span className="dot-sep">·</span>
            <span>{thread.crewCount} crew</span>
          </>
        ) : null}
        <button
          className={`icon-button thread-pin${pinned ? ' thread-pin-on' : ''}`}
          style={{ width: 22, height: 22, marginLeft: 'auto' }}
          title={pinned ? 'Unpin' : 'Pin to top'}
          onClick={(event) => {
            event.stopPropagation()
            void togglePin(thread.id)
          }}
          type="button"
        >
          <Icon name="pin" size={13} />
        </button>
      </div>
    </div>
  )
}

export function ThreadList() {
  const threads = useStore((state) => state.threads)
  const activeThreadId = useStore((state) => state.activeThreadId)
  const loading = useStore((state) => state.threadsLoading)
  const refresh = useStore((state) => state.refreshThreads)
  const setView = useStore((state) => state.setView)
  const filter = useStore((state) => state.settings.sidebarFilter)
  const pinnedIds = useStore((state) => state.settings.pinnedThreadIds)
  const setFilter = useStore((state) => state.setFilter)
  const [query, setQuery] = useState('')

  const groups = useMemo(() => {
    const needle = query.trim().toLowerCase()
    const listed = threads
      .filter((thread) => !thread.archived)
      .filter((thread) =>
        filter === 'working'
          ? thread.status === 'working'
          : filter === 'needs-you'
            ? Boolean(thread.needsYou) || thread.hasUnreads || thread.status === 'failed'
            : true,
      )
      .filter(
        (thread) =>
          !needle || (thread.title ?? '').toLowerCase().includes(needle) || thread.id.toLowerCase().includes(needle),
      )

    const pinned = listed.filter((thread) => pinnedIds.includes(thread.id))
    const working = listed.filter((thread) => !pinnedIds.includes(thread.id) && thread.status === 'working')
    const rest = listed.filter(
      (thread) => !pinnedIds.includes(thread.id) && thread.status !== 'working',
    )
    return [
      { label: 'Pinned', items: pinned },
      { label: 'Working now', items: working },
      { label: 'Recent', items: rest },
    ].filter((group) => group.items.length)
  }, [threads, query, filter, pinnedIds])

  return (
    <aside className="threads">
      <div className="threads-head">
        <h2>Builds</h2>
        <div className="threads-head-actions">
          <button className="icon-button" onClick={() => void refresh()} title="Refresh" type="button">
            <Icon name="refresh" size={15} />
          </button>
          <button className="icon-button" onClick={() => setView('new')} title="New build" type="button">
            <Icon name="plus" size={16} />
          </button>
        </div>
      </div>

      <div className="search">
        <Icon name="search" size={14} />
        <input
          value={query}
          placeholder="Search builds"
          onChange={(event) => setQuery(event.target.value)}
          spellCheck={false}
        />
      </div>

      <div className="filters">
        {FILTERS.map((entry) => (
          <button
            key={entry.id}
            type="button"
            className={`filter-pill${filter === entry.id ? ' filter-pill-on' : ''}`}
            onClick={() => void setFilter(entry.id)}
          >
            {entry.label}
          </button>
        ))}
      </div>

      <div className="threads-scroll">
        {loading && !groups.length ? <div className="list-note">Loading builds…</div> : null}
        {!loading && !groups.length ? (
          <div className="list-note">
            <p>{filter === 'all' ? 'No builds yet.' : 'Nothing in this view.'}</p>
            <button className="ghost-button" onClick={() => setView('new')} type="button">
              Start a build
            </button>
          </div>
        ) : null}
        {groups.map((group) => (
          <div key={group.label}>
            <div className="group-label">{group.label}</div>
            {group.items.map((thread) => (
              <ThreadRow
                key={thread.id}
                thread={thread}
                active={thread.id === activeThreadId}
                pinned={pinnedIds.includes(thread.id)}
              />
            ))}
          </div>
        ))}
      </div>
    </aside>
  )
}
