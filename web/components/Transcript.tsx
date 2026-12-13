'use client'

import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import type { Message } from '@/lib/types'
import type { ThreadFeed } from '@/lib/feed'
import { clockTime } from '@/lib/format'
import { Markdown } from './Markdown'
import { Icon } from './Icon'
import { useApp } from '@/lib/store'

function ToolRow({ name, text, live = false }: { name: string; text: string; live?: boolean }) {
  const [open, setOpen] = useState(false)
  const [copied, setCopied] = useState(false)
  const summary = text.split('\n').find((line) => line.trim()) ?? ''
  const lines = text.split('\n').length

  return (
    <div className="tool-row" data-open={open}>
      <button
        type="button"
        className="tool-head"
        aria-expanded={open}
        onClick={() => setOpen((value) => !value)}
      >
        <Icon name="chev" size={11} className="tool-chev" />
        <Icon name={live ? 'bolt' : 'terminal'} size={12} />
        <span className="tool-name">{name || 'tool'}</span>
        <span className="tool-summary">{summary}</span>
        {live ? <span className="dot dot-live dot-pulse" /> : null}
        <span className="faint tiny nowrap">{lines > 1 ? `${lines} lines` : ''}</span>
      </button>
      {open ? (
        <>
          <div className="tool-detail">{text || '(no output)'}</div>
          <div className="code-head" style={{ borderTop: '1px solid var(--line)', borderBottom: 0 }}>
            <button
              type="button"
              className="code-copy"
              onClick={async () => {
                await navigator.clipboard?.writeText(text)
                setCopied(true)
                setTimeout(() => setCopied(false), 1400)
              }}
            >
              <Icon name={copied ? 'check' : 'copy'} size={11} />
              {copied ? 'Copied' : 'Copy output'}
            </button>
          </div>
        </>
      ) : null}
    </div>
  )
}

function MessageRow({ message }: { message: Message }) {
  const editMessage = useApp((state) => state.editMessage)
  const [editing, setEditing] = useState(false)
  const [draft, setDraft] = useState(message.text)
  const [copied, setCopied] = useState(false)

  if (message.source === 'tool') {
    return <ToolRow name={message.tool ?? 'tool'} text={message.text} />
  }

  if (message.source === 'user') {
    return (
      <div className="msg msg-user" data-message={message.id}>
        <div className="msg-meta">
          <span className="msg-who">You</span>
          <span>{clockTime(message.createdAt)}</span>
          {message.pending ? (
            <span className="chip chip-warn" style={{ height: 18 }}>
              queued
            </span>
          ) : null}
          <span className="msg-tools">
            <button
              className="btn-icon"
              type="button"
              title="Copy"
              onClick={async () => {
                await navigator.clipboard?.writeText(message.text)
                setCopied(true)
                setTimeout(() => setCopied(false), 1400)
              }}
            >
              <Icon name={copied ? 'check' : 'copy'} size={13} />
            </button>
            <button
              className="btn-icon"
              type="button"
              title="Edit and resend"
              onClick={() => {
                setDraft(message.text)
                setEditing(true)
              }}
            >
              <Icon name="pencil" size={13} />
            </button>
          </span>
        </div>
        {editing ? (
          <div className="stack" style={{ gap: 6 }}>
            <textarea
              className="textarea"
              rows={3}
              value={draft}
              autoFocus
              onChange={(event) => setDraft(event.target.value)}
              onKeyDown={(event) => {
                if (event.key === 'Escape') setEditing(false)
                if (event.key === 'Enter' && (event.metaKey || event.ctrlKey)) {
                  setEditing(false)
                  if (draft.trim()) void editMessage(message.id, draft)
                }
              }}
            />
            <div className="row" style={{ gap: 6 }}>
              <button className="btn btn-sm" type="button" onClick={() => setEditing(false)}>
                Cancel
              </button>
              <button
                className="btn btn-sm btn-primary"
                type="button"
                disabled={!draft.trim()}
                onClick={() => {
                  setEditing(false)
                  if (draft.trim()) void editMessage(message.id, draft)
                }}
              >
                Resend from here
              </button>
            </div>
          </div>
        ) : (
          <div className="msg-bubble">{message.text}</div>
        )}
      </div>
    )
  }

  return (
    <div className="msg msg-assistant" data-message={message.id}>
      <div className="msg-meta">
        <span className="msg-who">Capy</span>
        {message.model ? <span className="chip chip-mono">{message.model}</span> : null}
        <span>{clockTime(message.createdAt)}</span>
        <span className="msg-tools">
          <button
            className="btn-icon"
            type="button"
            title="Copy message"
            onClick={async () => {
              await navigator.clipboard?.writeText(message.text)
              setCopied(true)
              setTimeout(() => setCopied(false), 1400)
            }}
          >
            <Icon name={copied ? 'check' : 'copy'} size={13} />
          </button>
        </span>
      </div>
      <Markdown text={message.text} />
    </div>
  )
}

const WINDOW_STEP = 200
const viewState = new Map<string, { scrollTop: number }>()

export function Transcript({ feed, threadId }: { feed: ThreadFeed; threadId: string }) {
  const scroller = useRef<HTMLDivElement>(null)
  const pinned = useRef(true)
  const [atBottom, setAtBottom] = useState(true)
  const [limit, setLimit] = useState(WINDOW_STEP)
  const restore = useRef(true)
  const pinToBottom = useRef(true)

  const visible = useMemo(
    () => (feed.items.length > limit ? feed.items.slice(-limit) : feed.items),
    [feed.items, limit],
  )
  const hidden = feed.items.length - visible.length

  const jump = useCallback(() => {
    const node = scroller.current
    if (!node) return
    node.scrollTop = node.scrollHeight
    pinned.current = true
    setAtBottom(true)
  }, [])

  useEffect(() => {
    const node = scroller.current
    if (!node) return undefined
    const saved = viewState.get(threadId)
    if (saved && restore.current) {
      restore.current = false
      pinToBottom.current = true
      requestAnimationFrame(() => {
        node.scrollTop = saved.scrollTop
        const near = node.scrollHeight - node.scrollTop - node.clientHeight < 120
        pinned.current = near
        setAtBottom(near)
      })
    }
    const onScroll = () => {
      const near = node.scrollHeight - node.scrollTop - node.clientHeight < 120
      pinned.current = near
      setAtBottom(near)
      viewState.set(threadId, { scrollTop: node.scrollTop })
    }
    node.addEventListener('scroll', onScroll, { passive: true })
    return () => {
      viewState.set(threadId, { scrollTop: node.scrollTop })
      node.removeEventListener('scroll', onScroll)
    }
  }, [threadId])

  useEffect(() => {
    setLimit(WINDOW_STEP)
    restore.current = true
    pinToBottom.current = true
  }, [threadId])

  const loadEarlier = useCallback(() => {
    const node = scroller.current
    if (!node) return
    const before = node.scrollHeight - node.scrollTop
    setLimit((current) => current + WINDOW_STEP)
    requestAnimationFrame(() => {
      if (!scroller.current) return
      scroller.current.scrollTop = scroller.current.scrollHeight - before
    })
  }, [])

  const streamLength = feed.live.reduce((sum, entry) => sum + entry.text.length, 0)

  useEffect(() => {
    const node = scroller.current
    if (!node) return
    if (pinToBottom.current) {
      pinToBottom.current = false
      node.scrollTop = node.scrollHeight
      viewState.set(threadId, { scrollTop: node.scrollTop })
      return
    }
    if (pinned.current) {
      node.scrollTop = node.scrollHeight
      viewState.set(threadId, { scrollTop: node.scrollTop })
    }
  }, [feed.items.length, feed.live.length, streamLength, threadId, visible.length])

  const empty = !feed.loading && feed.items.length === 0 && feed.live.length === 0

  return (
    <div className="transcript-wrap">
      <div className="transcript" ref={scroller} tabIndex={0} aria-label="Transcript">
        <div className="tx-inner">
          {feed.loading ? (
            <div className="sk-block">
              <span className="sk" style={{ width: 88, height: 8 }} />
              <span className="sk" style={{ width: '72%' }} />
              <span className="sk" style={{ width: '54%' }} />
            </div>
          ) : null}

          {empty ? (
            <div className="inline-empty">No messages yet. Say what you want built.</div>
          ) : null}

          {hidden > 0 ? (
            <button type="button" className="load-earlier" onClick={loadEarlier}>
              Load {Math.min(hidden, WINDOW_STEP)} earlier messages · {hidden} not rendered
            </button>
          ) : null}

          {visible.map((message) => (
            <MessageRow key={message.id} message={message} />
          ))}

          {feed.live.map((entry) =>
            entry.kind === 'tool' ? (
              <ToolRow key={entry.callId} name={entry.name ?? 'tool'} text={entry.text} live />
            ) : (
              <div className="msg msg-assistant" key={entry.callId}>
                <div className="msg-meta">
                  <span className="msg-who">Capy</span>
                  <span className="status status-working" style={{ fontSize: 'var(--fs-2xs)' }}>
                    <span className="dot" /> writing
                  </span>
                </div>
                <Markdown text={entry.text} />
                <span className="caret" aria-hidden="true" />
              </div>
            ),
          )}

          {feed.error ? (
            <div className="banner banner-bad" style={{ margin: 0 }}>
              <Icon name="bolt" size={14} />
              <span>
                <strong>Stream stopped.</strong> {feed.error}
              </span>
            </div>
          ) : null}

          {!feed.running && feed.items.length > 0 ? (
            <div className="transcript-end">
              <span className="dot dot-good" />
              Turn finished · {feed.items.length} messages
            </div>
          ) : null}
        </div>
      </div>
      {!atBottom ? (
        <button className="jump-latest" type="button" onClick={jump}>
          <Icon name="arrow-down" size={12} />
          Jump to latest
        </button>
      ) : null}
    </div>
  )
}
