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
  { id: 'registry', label: 'Add-ons', icon: 'grid' },
  { id: 'armor', label: 'Token armor', icon: 'gauge' },
  { id: 'appearance', label: 'Appearance', icon: 'palette' },
  { id: 'settings', label: 'Settings', icon: 'settings' },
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

function ThreadRow({ thread, active }: { thread: Thread; active: boolean }) {
  const openThread = useStore((state) => state.openThread)
  const cost = creditsToDollars(thread.usage?.totalCredits ?? 0)
  return (
    <button
      className={`thread-row${active ? ' thread-row-on' : ''}`}
      onClick={() => void openThread(thread.id)}
      type="button"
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
      </div>
    </button>
  )
}

export function ThreadList() {
  const threads = useStore((state) => state.threads)
  const activeThreadId = useStore((state) => state.activeThreadId)
  const loading = useStore((state) => state.threadsLoading)
  const refresh = useStore((state) => state.refreshThreads)
  const setView = useStore((state) => state.setView)
  const [query, setQuery] = useState('')

  const visible = useMemo(() => {
    const needle = query.trim().toLowerCase()
    const listed = threads.filter((thread) => !thread.archived)
    if (!needle) return listed
    return listed.filter((thread) => (thread.title ?? '').toLowerCase().includes(needle) || thread.id.includes(needle))
  }, [threads, query])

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

      <div className="threads-scroll">
        {loading && !visible.length ? <div className="list-note">Loading builds…</div> : null}
        {!loading && !visible.length ? (
          <div className="list-note">
            <p>No builds yet.</p>
            <button className="ghost-button" onClick={() => setView('new')} type="button">
              Start your first build
            </button>
          </div>
        ) : null}
        {visible.map((thread) => (
          <ThreadRow key={thread.id} thread={thread} active={thread.id === activeThreadId} />
        ))}
      </div>
    </aside>
  )
}
