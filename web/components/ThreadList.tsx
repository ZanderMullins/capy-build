'use client'

import { useMemo, useState } from 'react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { creditsToDollars } from '@/lib/types'
import { money, relativeTime } from '@/lib/format'
import { useApp } from '@/lib/store'
import { Icon } from './Icon'
import { StatusPill } from './StatusPill'

const FILTERS: Array<{ id: 'all' | 'working' | 'needs-you'; label: string }> = [
  { id: 'all', label: 'All' },
  { id: 'working', label: 'Working' },
  { id: 'needs-you', label: 'Needs you' },
]

export function ThreadList() {
  const threads = useApp((state) => state.threads)
  const loading = useApp((state) => state.threadsLoading)
  const refresh = useApp((state) => state.refreshThreads)
  const filter = useApp((state) => state.settings.sidebarFilter)
  const pinnedIds = useApp((state) => state.settings.pinnedThreadIds)
  const setFilter = useApp((state) => state.setFilter)
  const togglePin = useApp((state) => state.togglePin)
  const pathname = usePathname()
  const [query, setQuery] = useState('')

  const activeId = pathname.startsWith('/builds/') ? pathname.split('/')[2] : null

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
      .filter((thread) => !needle || (thread.title ?? '').toLowerCase().includes(needle))

    return [
      { label: 'Pinned', items: listed.filter((thread) => pinnedIds.includes(thread.id)) },
      {
        label: 'Working now',
        items: listed.filter((thread) => !pinnedIds.includes(thread.id) && thread.status === 'working'),
      },
      {
        label: 'Recent',
        items: listed.filter((thread) => !pinnedIds.includes(thread.id) && thread.status !== 'working'),
      },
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
          <Link className="icon-button" href="/new" title="New build">
            <Icon name="plus" size={16} />
          </Link>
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
            onClick={() => setFilter(entry.id)}
          >
            {entry.label}
          </button>
        ))}
      </div>

      <div className="threads-scroll">
        {loading && !groups.length ? <div className="list-note">Loading builds…</div> : null}
        {!loading && !groups.length ? (
          <div className="list-note">
            <p>No builds yet.</p>
            <Link className="ghost-button" href="/new">
              Start a build
            </Link>
          </div>
        ) : null}
        {groups.map((group) => (
          <div key={group.label}>
            <div className="group-label">{group.label}</div>
            {group.items.map((thread) => {
              const cost = creditsToDollars(thread.usage?.totalCredits ?? 0)
              const pinned = pinnedIds.includes(thread.id)
              return (
                <Link
                  key={thread.id}
                  href={`/builds/${thread.id}`}
                  className={`thread-row${thread.id === activeId ? ' thread-row-on' : ''}`}
                >
                  <div className="thread-row-top">
                    <span className="thread-title">{thread.title ?? 'Untitled build'}</span>
                    <StatusPill status={thread.status} small />
                  </div>
                  <div className="thread-row-meta">
                    <span>{relativeTime(thread.lastActivityAt ?? thread.updatedAt)}</span>
                    <span className="dot-sep">·</span>
                    <span className="mono-cost">{cost > 0 ? money(cost) : '—'}</span>
                    <span
                      className={`icon-button thread-pin${pinned ? ' thread-pin-on' : ''}`}
                      style={{ width: 22, height: 22, marginLeft: 'auto' }}
                      title={pinned ? 'Unpin' : 'Pin to top'}
                      onClick={(event) => {
                        event.preventDefault()
                        event.stopPropagation()
                        void togglePin(thread.id)
                      }}
                      role="button"
                      tabIndex={0}
                    >
                      <Icon name="pin" size={13} />
                    </span>
                  </div>
                </Link>
              )
            })}
          </div>
        ))}
      </div>
    </aside>
  )
}
