import { useState } from 'react'
import { creditsToDollars } from '../lib/feed'
import { money, relativeTime } from '../lib/format'
import { useStore } from '../lib/store'
import { Composer } from '../components/Composer'
import { Icon } from '../components/Icon'
import { StatusPill } from '../components/StatusPill'
import { Transcript } from '../components/Transcript'
import { ThreadInspector } from '../components/ThreadInspector'
import { ThreadMenu } from '../components/ThreadMenu'

export function ThreadDetailView() {
  const activeThreadId = useStore((state) => state.activeThreadId)
  const thread = useStore((state) => state.threads.find((item) => item.id === state.activeThreadId) ?? null)
  const feed = useStore((state) => (state.activeThreadId ? state.feeds[state.activeThreadId] : undefined))
  const interrupt = useStore((state) => state.interrupt)
  const stopThread = useStore((state) => state.stopThread)
  const renameThread = useStore((state) => state.renameThread)
  const loadOlder = useStore((state) => state.loadOlder)
  const setView = useStore((state) => state.setView)
  const setPalette = useStore((state) => state.setPalette)
  const threshold = useStore((state) => state.settings.costAlertThreshold)
  const inspectorOpen = useStore((state) => state.inspectorOpen)
  const toggleInspector = useStore((state) => state.toggleInspector)
  const [editing, setEditing] = useState(false)
  const [draft, setDraft] = useState('')

  if (!activeThreadId || !feed) {
    return (
      <div className="empty-state">
        <div className="empty-mark">⌘</div>
        <h2>Pick a build</h2>
        <p className="muted">Choose a build on the left, or start a new one from a recipe.</p>
        <div className="empty-actions">
          <button className="primary-button" onClick={() => setView('new')} type="button">
            <Icon name="hammer" size={15} />
            New build
          </button>
          <button className="ghost-button" onClick={() => setPalette(true)} type="button">
            <Icon name="search" size={15} />
            Command palette
            <kbd>⌘K</kbd>
          </button>
        </div>
      </div>
    )
  }

  const cost = creditsToDollars(thread?.usage?.totalCredits ?? 0)
  const running = feed.running || (thread ? thread.status === 'working' : false)
  const overThreshold = threshold > 0 && cost >= threshold

  const commitRename = () => {
    const next = draft.trim()
    setEditing(false)
    if (next && next !== thread?.title) void renameThread(activeThreadId, next)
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
            <span className={`chip${overThreshold ? ' chip-warn' : ''}`} title="This thread's spend">
              {money(cost)}
            </span>
            <span className="muted small">updated {relativeTime(thread?.lastActivityAt ?? thread?.updatedAt)}</span>
          </div>
        </div>
        <div className="detail-actions">
          <button
            className={`icon-button${inspectorOpen ? ' icon-on-soft' : ''}`}
            title="Subagents, files, and thread info"
            onClick={() => toggleInspector()}
            type="button"
          >
            <Icon name="layers" size={16} />
          </button>
          <ThreadMenu threadId={activeThreadId} archived={Boolean(thread?.archived)} />
          <button
            className="icon-button"
            title="Keyboard shortcuts"
            onClick={() => window.dispatchEvent(new CustomEvent('capy:shortcuts'))}
            type="button"
          >
            <Icon name="keyboard" size={16} />
          </button>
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
          <Transcript feed={feed} onLoadOlder={() => void loadOlder(activeThreadId)} />
          <Composer disabled={false} />
        </div>
        {inspectorOpen ? <ThreadInspector threadId={activeThreadId} /> : null}
      </div>
    </section>
  )
}
