'use client'

import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import type { Message } from '@/lib/types'
import type { ThreadFeed } from '@/lib/feed'
import { clockTime } from '@/lib/format'
import { Markdown } from './Markdown'
import { Icon } from './Icon'
import { CapyCmark } from './Brand'
import { useApp } from '@/lib/store'

const FILE_TOOLS = new Set(['edit', 'write', 'create', 'patch', 'apply_patch'])

function fileFromTool(tool: string, text: string) {
  const match = text.match(/([^\s'"`]+\.\w{1,5})\b/)
  return match ? match[1] : text.split('\n')[0].slice(0, 48)
}

function ToolRow({ name, text, live = false, arg }: { name: string; text: string; live?: boolean; arg?: string }) {
  const [open, setOpen] = useState(false)
  const [copied, setCopied] = useState(false)
  const summary = arg ?? text.split('\n').find((line) => line.trim()) ?? ''
  const lines = text.split('\n').length

  return (
    <div className="tool-row" data-open={open}>
      <button type="button" className="tool-head" aria-expanded={open} onClick={() => setOpen((value) => !value)}>
        <Icon name="chevron" size={11} className="tool-chev" />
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

function ArtifactRow({ name, text }: { name: string; text: string }) {
  const file = fileFromTool(name, text)
  return (
    <div className="artifact">
      <span className="artifact-glyph">
        <Icon name="code" size={13} />
      </span>
      <span className="artifact-main">
        <span className="artifact-name">{file}</span>
        <span className="artifact-sub">
          {name === 'edit' ? 'Edited by Capy' : 'Written by Capy'} · {text.split('\n').filter(Boolean).length} lines
        </span>
      </span>
    </div>
  )
}

function ToolRun({
  items,
  live = false,
}: {
  items: Array<{ id: string; name: string; text: string; at?: string }>
  live?: boolean
}) {
  const [open, setOpen] = useState(live)
  const arts = items.filter((item) => FILE_TOOLS.has(item.name))
  const calls = items.filter((item) => !FILE_TOOLS.has(item.name))
  const firstAt = items[0]?.at
  const lastAt = items[items.length - 1]?.at
  const first = firstAt ? new Date(firstAt).getTime() : 0
  const last = lastAt ? new Date(lastAt).getTime() : 0
  const seconds = first && last ? Math.max(0, (last - first) / 1000) : 0
  const timing = seconds >= 1 ? `${seconds < 10 ? seconds.toFixed(1) : Math.round(seconds)}s` : null
  const label = arts.length && !calls.length ? 'File changes' : arts.length ? 'Tools and files' : 'Tool calls'

  return (
    <>
      {arts.map((item) => (
        <ArtifactRow key={item.id} name={item.name} text={item.text} />
      ))}
      {calls.length ? (
        <div className="tool-run" data-live={live}>
          <button
            type="button"
            className="tool-run-head"
            aria-expanded={open}
            onClick={() => setOpen((value) => !value)}
          >
            <Icon name="chevron" size={11} className="tool-chev" style={{ transform: open ? 'rotate(90deg)' : undefined }} />
            <Icon name={live ? 'bolt' : 'terminal'} size={13} />
            <span className="tool-run-label">
              {label} <b>{calls.length}</b>
              {live ? ' · running' : ''}
            </span>
            <span className="tool-run-count">{timing ?? `${calls.length}×`}</span>
            {live ? <span className="dot dot-live dot-pulse" /> : <span className="faint tiny">{open ? 'hide' : 'show'}</span>}
          </button>
          {open ? (
            <div className="tool-run-body">
              {calls.map((item) => (
                <ToolRow key={item.id} name={item.name} text={item.text} live={live} arg={item.text.split('\n')[0]} />
              ))}
            </div>
          ) : null}
        </div>
      ) : null}
    </>
  )
}

function UserTurn({ message }: { message: Message }) {
  const editMessage = useApp((state) => state.editMessage)
  const [editing, setEditing] = useState(false)
  const [draft, setDraft] = useState(message.text)
  const [copied, setCopied] = useState(false)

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

type Part = { kind: 'text'; message: Message } | { kind: 'run'; items: Array<{ id: string; name: string; text: string; at?: string }> }

function groupTurn(messages: Message[]): Part[] {
  const parts: Part[] = []
  let run: Array<{ id: string; name: string; text: string; at?: string }> = []
  const flush = () => {
    if (run.length) {
      parts.push({ kind: 'run', items: run })
      run = []
    }
  }
  for (const message of messages) {
    if (message.source === 'tool') {
      run.push({ id: message.id, name: message.tool ?? 'tool', text: message.text, at: message.createdAt })
    } else {
      flush()
      parts.push({ kind: 'text', message })
    }
  }
  flush()
  return parts
}

function AgentTurn({ messages }: { messages: Message[] }) {
  const [copied, setCopied] = useState(false)
  const head = messages[0]
  const parts = groupTurn(messages)
  const text = messages
    .filter((message) => message.source !== 'tool')
    .map((message) => message.text)
    .join('\n\n')

  return (
    <div className="turn">
      <CapyCmark size={22} />
      <div className="turn-body">
        <div className="turn-head">
          <span className="turn-who">Capy</span>
          {head?.model ? <span className="chip chip-mono">{head.model}</span> : null}
          <span>{clockTime(head?.createdAt)}</span>
          <span className="msg-tools">
            <button
              className="btn-icon"
              type="button"
              title="Copy turn"
              onClick={async () => {
                await navigator.clipboard?.writeText(text)
                setCopied(true)
                setTimeout(() => setCopied(false), 1400)
              }}
            >
              <Icon name={copied ? 'check' : 'copy'} size={13} />
            </button>
          </span>
        </div>
        {parts.map((part, index) =>
          part.kind === 'run' ? (
            <ToolRun key={`run-${index}`} items={part.items} />
          ) : (
            <Markdown key={part.message.id} text={part.message.text} />
          ),
        )}
      </div>
    </div>
  )
}

const WINDOW_STEP = 200
const viewState = new Map<string, { scrollTop: number }>()

type Block = { kind: 'user'; message: Message } | { kind: 'turn'; messages: Message[]; key: string }

function toBlocks(messages: Message[]): Block[] {
  const blocks: Block[] = []
  let turn: Message[] = []
  const flush = () => {
    if (turn.length) {
      blocks.push({ kind: 'turn', messages: turn, key: `turn-${turn[0].id}` })
      turn = []
    }
  }
  for (const message of messages) {
    if (message.source === 'user') {
      flush()
      blocks.push({ kind: 'user', message })
    } else {
      turn.push(message)
    }
  }
  flush()
  return blocks
}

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
  const blocks = useMemo(() => toBlocks(visible), [visible])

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

          {blocks.map((block) =>
            block.kind === 'user' ? (
              <UserTurn key={block.message.id} message={block.message} />
            ) : (
              <AgentTurn key={block.key} messages={block.messages} />
            ),
          )}

          {feed.live.length ? (
            <div className="turn" data-live="true">
              <CapyCmark size={22} />
              <div className="turn-body">
                <div className="turn-head">
                  <span className="turn-who">Capy</span>
                  <span className="status status-working" style={{ fontSize: 'var(--fs-2xs)' }}>
                    <span className="dot" /> writing
                  </span>
                </div>
                {groupTurn(
                  feed.live.map((entry, index) => ({
                    id: entry.callId,
                    source: entry.kind === 'tool' ? ('tool' as const) : ('assistant' as const),
                    tool: entry.name,
                    text: entry.text,
                    createdAt: undefined,
                    model: undefined,
                    _i: index,
                  })) as unknown as Message[],
                ).map((part, index) =>
                  part.kind === 'run' ? (
                    <ToolRun key={`live-run-${index}`} items={part.items} live />
                  ) : (
                    <div key={`live-${index}`}>
                      <Markdown text={part.message.text} />
                      <span className="caret" aria-hidden="true" />
                    </div>
                  ),
                )}
              </div>
            </div>
          ) : null}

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
