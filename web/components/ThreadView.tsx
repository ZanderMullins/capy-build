'use client'

import { useEffect, useState } from 'react'
import { creditsToDollars } from '@/lib/types'
import { money, relativeTime } from '@/lib/format'
import { useApp } from '@/lib/store'
import { Composer } from './Composer'
import { Capybara } from './Capybara'
import { Icon } from './Icon'
import { Inspector } from './Inspector'
import { StatusPill } from './StatusPill'
import { Transcript } from './Transcript'
import { ThreadMenu } from './ThreadMenu'

export function ThreadView({ threadId }: { threadId: string }) {
  const openThread = useApp((state) => state.openThread)
  const feed = useApp((state) => state.feeds[threadId])
  const thread = useApp((state) => state.threads.find((item) => item.id === threadId) ?? null)
  const interrupt = useApp((state) => state.interrupt)
  const stopThread = useApp((state) => state.stopThread)
  const renameThread = useApp((state) => state.renameThread)
  const inspectorOpen = useApp((state) => state.inspectorOpen)
  const toggleInspector = useApp((state) => state.toggleInspector)
  const threshold = useApp((state) => state.settings.costAlertThreshold)
  const [editing, setEditing] = useState(false)
  const [draft, setDraft] = useState('')

  useEffect(() => {
    if (!feed) void openThread(threadId)
  }, [threadId, feed, openThread])

  if (!feed) {
    return (
      <div className="empty-state">
        <div className="empty-mark">
          <Capybara size={72} mood="think" />
        </div>
        <p className="muted">Opening thread…</p>
      </div>
    )
  }

  const cost = creditsToDollars(thread?.usage?.totalCredits ?? 0)
  const running = feed.running || thread?.status === 'working'
  const overThreshold = threshold > 0 && cost >= threshold

  const commitRename = () => {
    const next = draft.trim()
    setEditing(false)
    if (next && next !== thread?.title) void renameThread(threadId, next)
  }

  return (
    <section className="detail">
      <header className="detail-head">
        <div className="detail-title">
          {editing ? (
            <input
              className="title-input"
              value={draft}
              autoFocus
              onChange={(event) => setDraft(event.target.value)}
              onBlur={commitRename}
              onKeyDown={(event) => {
                if (event.key === 'Enter') commitRename()
                if (event.key === 'Escape') setEditing(false)
              }}
            />
          ) : (
            <h1
              onDoubleClick={() => {
                setDraft(thread?.title ?? '')
                setEditing(true)
              }}
              title="Double-click to rename"
            >
              {thread?.title ?? 'Untitled build'}
            </h1>
          )}
          <div className="detail-sub">
            {thread ? <StatusPill status={thread.status} /> : null}
            {feed.connection === 'open' ? (
              <span className="chip chip-live">
                <span className="pill-dot pulse" />
                live
              </span>
            ) : (
              <span className="chip">{feed.connection}</span>
            )}
            <span className="chip">{thread?.lastModelId ?? 'default model'}</span>
            <span className={`chip${overThreshold ? ' chip-warn' : ''}`}>{money(cost)}</span>
            <span className="muted small">updated {relativeTime(thread?.lastActivityAt ?? thread?.updatedAt)}</span>
          </div>
        </div>
        <div className="detail-actions">
          <button
            className={`icon-button${inspectorOpen ? ' icon-on-soft' : ''}`}
            title="Subagents, files, and info"
            onClick={() => toggleInspector()}
            type="button"
          >
            <Icon name="layers" size={16} />
          </button>
          <ThreadMenu threadId={threadId} archived={Boolean(thread?.archived)} />
          <button className="ghost-button" onClick={() => void interrupt()} disabled={!running} type="button">
            <Icon name="bolt" size={15} />
            Interrupt
          </button>
          <button className="danger-button" onClick={() => void stopThread()} type="button">
            <Icon name="stop" size={14} />
            Stop
          </button>
        </div>
      </header>

      <div className="detail-body">
        <div className="detail-main">
          <Transcript feed={feed} />
          <Composer />
        </div>
        {inspectorOpen ? <Inspector threadId={threadId} /> : null}
      </div>
    </section>
  )
}
