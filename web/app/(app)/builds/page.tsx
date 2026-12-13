'use client'

import { useEffect, useMemo, useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useApp } from '@/lib/store'
import { creditsToDollars } from '@/lib/types'
import { money, relativeTime } from '@/lib/format'
import { EmptyState, Page, PageHead, Segmented, SearchBox, useListKeys } from '@/components/ui'
import { Icon } from '@/components/Icon'
import { StatusPill } from '@/components/StatusPill'
import { RowSkeleton } from '@/components/Skeleton'

type Filter = 'all' | 'working' | 'needs-you' | 'archived'
type Sort = 'recent' | 'cost' | 'title'

export default function BuildsPage() {
  const router = useRouter()
  const threads = useApp((state) => state.threads)
  const loading = useApp((state) => state.threadsLoading)
  const projects = useApp((state) => state.projects)
  const refresh = useApp((state) => state.refreshThreads)
  const [filter, setFilter] = useState<Filter>('all')
  const [query, setQuery] = useState('')
  const [sort, setSort] = useState<Sort>('recent')

  useEffect(() => {
    const initial = new URLSearchParams(window.location.search).get('filter')
    if (initial) setFilter(initial as Filter)
    void refresh(true)
  }, [refresh])

  const rows = useMemo(() => {
    const needle = query.trim().toLowerCase()
    const base = threads
      .filter((thread) => (filter === 'archived' ? thread.archived : !thread.archived))
      .filter((thread) =>
        filter === 'working'
          ? thread.status === 'working'
          : filter === 'needs-you'
            ? thread.hasUnreads || thread.status === 'failed' || thread.status === 'waiting'
            : true,
      )
      .filter((thread) => !needle || (thread.title ?? '').toLowerCase().includes(needle))
    const sorted = [...base]
    if (sort === 'cost') {
      sorted.sort((a, b) => (b.usage?.totalCredits ?? 0) - (a.usage?.totalCredits ?? 0))
    } else if (sort === 'title') {
      sorted.sort((a, b) => (a.title ?? '').localeCompare(b.title ?? ''))
    } else {
      sorted.sort(
        (a, b) =>
          new Date(b.lastActivityAt ?? b.updatedAt).getTime() - new Date(a.lastActivityAt ?? a.updatedAt).getTime(),
      )
    }
    return sorted
  }, [threads, filter, query, sort])

  const { activeIndex, setActiveIndex } = useListKeys(rows.length, (index) => {
    const thread = rows[index]
    if (thread) router.push(`/builds/${thread.id}`)
  })

  const counts = {
    all: threads.filter((thread) => !thread.archived).length,
    working: threads.filter((thread) => !thread.archived && thread.status === 'working').length,
    'needs-you': threads.filter(
      (thread) => !thread.archived && (thread.hasUnreads || thread.status === 'failed' || thread.status === 'waiting'),
    ).length,
    archived: threads.filter((thread) => thread.archived).length,
  }

  return (
    <Page>
      <PageHead
        title="Builds"
        sub="Every thread, its machine, and what it has spent. j/k to move, Enter to open."
        actions={
          <>
            <button className="btn" type="button" onClick={() => void refresh()}>
              <Icon name="refresh" size={14} />
              Refresh
            </button>
            <Link className="btn btn-primary" href="/new">
              <Icon name="plus" size={14} />
              New build
            </Link>
          </>
        }
      />

      <div className="toolbar">
        <Segmented
          label="Filter builds"
          value={filter}
          onChange={(id) => {
            setFilter(id)
            setActiveIndex(-1)
          }}
          options={[
            { id: 'all', label: 'All', count: counts.all },
            { id: 'working', label: 'Working', count: counts.working },
            { id: 'needs-you', label: 'Needs you', count: counts['needs-you'] },
            { id: 'archived', label: 'Archived', count: counts.archived },
          ]}
        />
        <SearchBox value={query} onChange={setQuery} placeholder="Filter builds" />
        <span className="toolbar-spacer" />
        <label className="row tiny faint" style={{ gap: 6 }}>
          Sort
          <select className="select input-sm" value={sort} onChange={(event) => setSort(event.target.value as Sort)}>
            <option value="recent">Recent activity</option>
            <option value="cost">Cost</option>
            <option value="title">Title</option>
          </select>
        </label>
      </div>

      <div className="data-table builds">
        <div className="data-head">
          <span />
          <span>Build</span>
          <span>Project</span>
          <span style={{ textAlign: 'right' }}>Spend</span>
          <span style={{ textAlign: 'right' }}>Updated</span>
          <span>Status</span>
        </div>
        {loading && !rows.length ? <RowSkeleton rows={6} /> : null}
        {rows.map((thread, index) => {
          const project = projects.find((item) => item.id === thread.projectId)
          return (
            <Link
              key={thread.id}
              href={`/builds/${thread.id}`}
              className="data-row"
              data-list-index={index}
              data-active={index === activeIndex}
              onMouseEnter={() => setActiveIndex(index)}
            >
              <span
                className="row-glyph"
                data-state={
                  thread.status === 'working'
                    ? 'working'
                    : thread.status === 'failed'
                      ? 'failed'
                      : thread.status === 'waiting'
                        ? 'waiting'
                        : 'idle'
                }
              >
                <Icon name={thread.status === 'failed' ? 'x' : thread.status === 'working' ? 'bolt' : 'layers'} size={13} />
              </span>
              <span className="list-main">
                <span className="list-title">{thread.title ?? 'Untitled build'}</span>
                <span className="list-sub">
                  <span>{thread.lastModelId ?? 'default model'}</span>
                  <span className="sep" />
                  <span>created {relativeTime(thread.createdAt)}</span>
                </span>
              </span>
              <span className="cell-soft">{project?.name ?? '—'}</span>
              <span className="cell-num">{money(creditsToDollars(thread.usage?.totalCredits ?? 0))}</span>
              <span className="cell-when">{relativeTime(thread.lastActivityAt ?? thread.updatedAt)}</span>
              <span>
                <StatusPill status={thread.status} />
              </span>
            </Link>
          )
        })}
        {!loading && !rows.length ? (
          <EmptyState
            title={filter === 'archived' ? 'Nothing archived' : query ? 'No builds match that filter' : 'No builds yet'}
            body={
              filter === 'archived'
                ? 'Builds you stop land here, restorable at any time.'
                : query
                  ? 'Try a shorter search or clear the filter.'
                  : 'Start a build and it appears here with its machine, spend and status.'
            }
            mascot={!query && filter === 'all'}
            action={
              <Link className="btn btn-primary" href="/new">
                <Icon name="hammer" size={14} />
                New build
              </Link>
            }
          />
        ) : null}
      </div>
    </Page>
  )
}
