import { useEffect, useRef } from 'react'
import type { Message } from '@shared/types'
import type { ThreadFeed } from '../lib/feed'
import { clockTime, shortId } from '../lib/format'
import { Markdown } from './Markdown'

function MessageRow({ message }: { message: Message }) {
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
        </div>
        <div className="bubble bubble-user">{message.text}</div>
      </div>
    )
  }
  return (
    <div className="row row-assistant">
      <div className="row-meta">
        <span className="row-who">Capy</span>
        {message.model ? <span className="row-model">{message.model}</span> : null}
        <span className="row-time">{clockTime(message.createdAt)}</span>
      </div>
      <Markdown text={message.text} />
    </div>
  )
}

export function Transcript({ feed, onLoadOlder }: { feed: ThreadFeed; onLoadOlder: () => void }) {
  const scroller = useRef<HTMLDivElement>(null)
  const pinned = useRef(true)

  useEffect(() => {
    const node = scroller.current
    if (!node) return
    const onScroll = () => {
      pinned.current = node.scrollHeight - node.scrollTop - node.clientHeight < 120
    }
    node.addEventListener('scroll', onScroll, { passive: true })
    return () => node.removeEventListener('scroll', onScroll)
  }, [])

  useEffect(() => {
    const node = scroller.current
    if (node && pinned.current) node.scrollTop = node.scrollHeight
  }, [feed.items.length, feed.live])

  return (
    <div className="transcript" ref={scroller}>
      {feed.hasOlder ? (
        <button className="ghost-button load-older" onClick={onLoadOlder}>
          Load earlier messages
        </button>
      ) : null}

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
              <span className="row-who">Capy</span>
              <span className="row-time">writing…</span>
            </div>
            <Markdown text={entry.text} />
          </div>
        ),
      )}

      {feed.error ? (
        <div className="transcript-error">
          <strong>Stream stopped.</strong> {feed.error}
          <span className="muted"> id {shortId(feed.items.at(-1)?.id ?? '')}</span>
        </div>
      ) : null}
    </div>
  )
}
