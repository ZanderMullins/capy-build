'use client'

import { useEffect, useMemo, useState } from 'react'
import { creditsToDollars } from '@/lib/types'
import { money, relativeTime } from '@/lib/format'
import { useApp } from '@/lib/store'
import { ChatBar } from './Composer'
import { Icon } from './Icon'
import { MessagesSkeleton } from './Skeleton'
import { Inspector } from './Inspector'
import { StatusPill } from './StatusPill'
import { Transcript } from './Transcript'
import { Menu } from './ui'

export function ThreadView({ threadId }: { threadId: string }) {
  const openThread = useApp((state) => state.openThread)
  const feed = useApp((state) => state.feeds[threadId])
  const thread = useApp((state) => state.threads.find((item) => item.id === threadId) ?? null)
  const interrupt = useApp((state) => state.interrupt)
  const stopThread = useApp((state) => state.stopThread)
  const renameThread = useApp((state) => state.renameThread)
  const unarchiveThread = useApp((state) => state.unarchiveThread)
  const markUnread = useApp((state) => state.markUnread)
  const togglePin = useApp((state) => state.togglePin)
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
      <section className="thread">
        <header className="thread-head">
          <span className="sk" style={{ width: 220, height: 14 }} />
        </header>
        <div className="thread-body">
          <div className="thread-col">
            <div className="transcript">
              <MessagesSkeleton />
            </div>
            <ChatBar />
          </div>
        </div>
      </section>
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
    <section className="thread">
      <header className="thread-head">
        {editing ? (
          <input
            className="input thread-title-input"
            value={draft}
            autoFocus
            aria-label="Build title"
            onChange={(event) => setDraft(event.target.value)}
            onBlur={commitRename}
            onKeyDown={(event) => {
              if (event.key === 'Enter') commitRename()
              if (event.key === 'Escape') setEditing(false)
            }}
          />
        ) : (
          <button
            className="thread-title-btn"
            type="button"
            title="Rename build"
            onClick={() => {
              setDraft(thread?.title ?? '')
              setEditing(true)
            }}
          >
            <span className="truncate">{thread?.title ?? 'Untitled build'}</span>
            <Icon name="pencil" size={12} className="faint" />
          </button>
        )}

        <div className="thread-meta">
          {thread ? <StatusPill status={thread.status} /> : null}
          {elapsed ? <span className="chip chip-accent">{elapsed}</span> : null}
          {thread?.lastModelId ? <span className="chip chip-mono">{thread.lastModelId}</span> : null}
          <span className={`chip${overThreshold ? ' chip-warn' : ''}`} title="Spend on this build">
            {money(cost)}
          </span>
        </div>

        <div className="thread-actions">
          <button
            className="btn-icon"
            type="button"
            aria-pressed={inspectorOpen}
            title="Details panel"
            onClick={() => toggleInspector()}
          >
            <Icon name="sidebar" size={15} />
          </button>
          <Menu label="Build actions" icon="dots">
            {(close) => (
              <>
                <button
                  className="menu-item"
                  type="button"
                  onClick={() => {
                    close()
                    void togglePin(threadId)
                  }}
                >
                  <Icon name="pin" size={14} />
                  Pin / unpin
                </button>
                <button
                  className="menu-item"
                  type="button"
                  onClick={() => {
                    close()
                    void markUnread(threadId)
                  }}
                >
                  <Icon name="bell" size={14} />
                  Mark unread
                </button>
                {thread?.archived ? (
                  <button
                    className="menu-item"
                    type="button"
                    onClick={() => {
                      close()
                      void unarchiveThread(threadId)
                    }}
                  >
                    <Icon name="refresh" size={14} />
                    Restore build
                  </button>
                ) : null}
                <div className="menu-sep" />
                <button
                  className="menu-item"
                  type="button"
                  onClick={() => {
                    close()
                    void navigator.clipboard?.writeText(threadId)
                  }}
                >
                  <Icon name="copy" size={14} />
                  Copy build id
                </button>
              </>
            )}
          </Menu>
          <button className="btn btn-sm" onClick={() => void interrupt()} disabled={!running} type="button">
            <Icon name="bolt" size={13} />
            <span>Interrupt</span>
          </button>
          <button className="btn btn-sm btn-danger" onClick={() => void stopThread()} type="button">
            <Icon name="stop" size={12} />
            <span>Stop</span>
          </button>
        </div>
      </header>

      <div className="thread-body">
        <div className="thread-col">
          {feed.items.length === 0 && !feed.loading && feed.live.length === 0 ? (
            <div className="transcript">
              <div className="tx-inner">
                <div className="empty" style={{ paddingTop: '12vh' }}>
                  <span className="empty-mark">
                    <Icon name="terminal" size={24} />
                  </span>
                  <h3>This build has a machine and a model — give it a job</h3>
                  <p>The thread starts empty. Send a message, or start from one of these.</p>
                  <div className="stack" style={{ gap: 6, width: '100%', maxWidth: 420, marginTop: 8 }}>
                    {[
                      'Read this repository and tell me what it does.',
                      'Run the test suite and fix whatever fails.',
                      'What is the smallest useful thing to ship today?',
                    ].map((prompt) => (
                      <button
                        key={prompt}
                        type="button"
                        className="btn"
                        style={{ justifyContent: 'flex-start' }}
                        onClick={() => window.dispatchEvent(new CustomEvent('capy:insert-prompt', { detail: prompt }))}
                      >
                        <Icon name="arrow" size={12} />
                        {prompt}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          ) : (
            <Transcript feed={feed} threadId={threadId} />
          )}
          <ChatBar />
        </div>
        {inspectorOpen ? <Inspector threadId={threadId} /> : null}
      </div>

      {thread ? (
        <span className="sr-only">Build {thread.id} updated {relativeTime(thread.updatedAt)}</span>
      ) : null}
    </section>
  )
}


function RunPill({ running, liveCount }: { running: boolean; liveCount: number }) {
  if (!running) return null
  return (
    <div className="run-pill-row">
      <span className="run-pill">
        <span className="dot dot-live dot-pulse" />
        Working{liveCount ? ` · ${liveCount} step${liveCount === 1 ? '' : 's'}` : ''}
        <Icon name="chevron" size={10} style={{ transform: 'rotate(180deg)' }} />
      </span>
    </div>
  )
}
