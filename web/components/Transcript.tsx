import { useEffect, useRef, useState } from 'react'
import type { Message } from '@/lib/types'
import type { ThreadFeed } from '@/lib/feed'
import { clockTime } from '@/lib/format'
import { Markdown } from './Markdown'
import { Icon } from './Icon'
import { CapyFaceImg } from './Brand'
import { useApp } from '@/lib/store'

function MessageRow({ message }: { message: Message }) {
  const editMessage = useApp((state) => state.editMessage)
  const [editing, setEditing] = useState(false)
  const [draft, setDraft] = useState(message.text)
  if (message.source === 'tool') {
    return (
      <div className="row row-tool">
        <span className="tool-dot" />
        <span className="tool-name">{message.tool ?? 'tool'}</span>
        <span className="tool-text">{message.text}</span>
        <span className="row-time">{clockTime(message.createdAt)}</span>
      </div>
    )
  }
  if (message.source === 'user') {
    return (
      <div className="row row-user">
        <div className="row-meta">
          <span className="row-who">{message.authorName || 'you'}</span>
          <span className="row-time">{clockTime(message.createdAt)}</span>
          <button
            className="icon-button row-edit"
            type="button"
            title="Revise this message"
            onClick={() => {
              setDraft(message.text)
              setEditing((value) => !value)
            }}
          >
            <Icon name="pencil" size={13} />
          </button>
        </div>
        {editing ? (
          <div className="bubble bubble-user edit-box">
            <textarea
              value={draft}
              rows={3}
              onChange={(event) => setDraft(event.target.value)}
              onKeyDown={(event) => {
                if (event.key === 'Escape') setEditing(false)
                if (event.key === 'Enter' && (event.metaKey || event.ctrlKey)) {
                  setEditing(false)
                  void editMessage(message.id, draft)
                }
              }}
            />
            <div className="edit-actions">
              <button className="ghost-button" type="button" onClick={() => setEditing(false)}>
                Cancel
              </button>
              <button
                className="primary-button"
                type="button"
                onClick={() => {
                  setEditing(false)
                  void editMessage(message.id, draft)
                }}
              >
                Revise
              </button>
            </div>
          </div>
        ) : (
          <div className="bubble bubble-user">{message.text}</div>
        )}
      </div>
    )
  }
  return (
    <div className="row row-assistant">
      <div className="row-meta">
        <span className="row-who-row">
          <span className="capy-avatar">
            <CapyFaceImg size={20} />
          </span>
          <span className="row-who">Capy</span>
        </span>
        <button
          className="icon-button copy-button"
          type="button"
          title="Copy message"
          onClick={() => void navigator.clipboard?.writeText(message.text)}
        >
          <Icon name="clipboard" size={13} />
        </button>
        {message.model ? <span className="row-model">{message.model}</span> : null}
        <span className="row-time">{clockTime(message.createdAt)}</span>
      </div>
      <Markdown text={message.text} />
    </div>
  )
}

export function Transcript({ feed, onLoadOlder }: { feed: ThreadFeed; onLoadOlder?: () => void }) {
  const scroller = useRef<HTMLDivElement>(null)
  const pinned = useRef(true)
  const [atBottom, setAtBottom] = useState(true)

  useEffect(() => {
    const node = scroller.current
    if (!node) return
    const onScroll = () => {
      pinned.current = node.scrollHeight - node.scrollTop - node.clientHeight < 120
      setAtBottom(pinned.current)
    }
    node.addEventListener('scroll', onScroll, { passive: true })
    return () => node.removeEventListener('scroll', onScroll)
  }, [])

  useEffect(() => {
    const node = scroller.current
    if (node && pinned.current) node.scrollTop = node.scrollHeight
  }, [feed.items.length, feed.live])

  const jump = () => {
    const node = scroller.current
    if (!node) return
    node.scrollTop = node.scrollHeight
    pinned.current = true
    setAtBottom(true)
  }

  return (
    <div className="transcript-wrap">
      <div className="transcript" ref={scroller}>
      {feed.loading ? <div className="transcript-empty">Loading transcript…</div> : null}

      {!feed.loading && feed.items.length === 0 && feed.live.length === 0 ? (
        <div className="transcript-empty">
          <p>No messages yet.</p>
          <p className="muted">Send a message below to wake the agent.</p>
        </div>
      ) : null}

      {feed.items.map((message) => (
        <MessageRow key={message.id} message={message} />
      ))}

      {feed.live.map((entry) =>
        entry.kind === 'tool' ? (
          <div className="row row-tool row-live" key={entry.callId}>
            <span className="tool-dot pulse" />
            <span className="tool-name">{entry.name ?? 'tool'}</span>
            <span className="tool-text">{entry.text}</span>
          </div>
        ) : (
          <div className="row row-assistant row-live" key={entry.callId}>
            <div className="row-meta">
              <span className="row-who-row">
                <span className="capy-avatar">
                  <CapyFaceImg face="glasses" size={20} />
                </span>
                <span className="row-who">Capy</span>
              </span>
              <span className="capy-typing">
                writing<i />
                <i />
                <i />
              </span>
            </div>
            <Markdown text={entry.text} />
          </div>
        ),
      )}

      {feed.error ? (
        <div className="transcript-error">
          <strong>Stream stopped.</strong> {feed.error}
        </div>
      ) : null}
      </div>
      {!atBottom ? (
        <button className="jump-button" type="button" onClick={jump} title="Jump to the newest message">
          <Icon name="arrow" size={15} style={{ transform: 'rotate(90deg)' }} />
        </button>
      ) : null}
    </div>
  )
}
