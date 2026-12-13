'use client'

import { useEffect, useMemo, useState } from 'react'
import { creditsToDollars } from '@/lib/types'
import { money, relativeTime } from '@/lib/format'
import { useApp } from '@/lib/store'
import { Composer } from './Composer'
import { CapyArt, CapyFaceImg } from './Brand'
import { MessagesSkeleton } from './Skeleton'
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
  const [runStartedAt, setRunStartedAt] = useState<number | null>(null)
  const [now, setNow] = useState(Date.now())

  useEffect(() => {
    if (!feed?.running) {
      setRunStartedAt(null)
      return undefined
    }
    setRunStartedAt((current) => current ?? Date.now())
    const timer = setInterval(() => setNow(Date.now()), 1000)
    return () => clearInterval(timer)
  }, [feed?.running])

  const elapsed = useMemo(() => {
    if (!runStartedAt) return null
    const seconds = Math.max(0, Math.round((now - runStartedAt) / 1000))
    return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`
  }, [runStartedAt, now])

  useEffect(() => {
    if (!feed) void openThread(threadId)
  }, [threadId, feed, openThread])

  if (!feed) {
    return (
      <div className="empty-state">
        <div className="empty-mark">
          <CapyFaceImg size={72} />
        </div>
        <p className="muted">Opening thread…</p>
        <MessagesSkeleton />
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
            {elapsed ? (
              <span className="chip chip-live">
                <Icon name="clock" size={11} />
                {elapsed}
              </span>
            ) : null}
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
          {feed.items.length === 0 && !feed.loading ? (
            <div className="thread-start">
              <CapyArt />
              <h2>This thread is waiting for its first message</h2>
              <p className="muted">
                It has a machine and a model. Give it a job — or start from one of these.
              </p>
              <div className="thread-start-actions">
                {[
                  'Read this repository and tell me what it does.',
                  'Run the test suite and fix whatever fails.',
                  'What is the smallest useful thing to ship today?',
                ].map((prompt) => (
                  <button
                    key={prompt}
                    type="button"
                    className="suggestion"
                    onClick={() => window.dispatchEvent(new CustomEvent('capy:insert-prompt', { detail: prompt }))}
                  >
                    {prompt}
                  </button>
                ))}
              </div>
            </div>
          ) : (
            <Transcript feed={feed} />
          )}
          <Composer />
        </div>
        {inspectorOpen ? <Inspector threadId={threadId} /> : null}
      </div>
    </section>
  )
}
