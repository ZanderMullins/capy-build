import { useState } from 'react'
import type { Message } from '@shared/types'
import { creditsToDollars } from '../lib/feed'
import { money, relativeTime } from '../lib/format'
import { api } from '../lib/bridge'
import { useStore } from '../lib/store'
import { Icon } from './Icon'
import { StatusPill } from './StatusPill'

type Tab = 'subagents' | 'files' | 'info'

/** Stable empties: a fresh [] per selector call makes zustand re-render forever. */
const NO_SUBAGENTS: never[] = []
const NO_FILES: never[] = []

function bytes(size: number): string {
  if (!Number.isFinite(size)) return '—'
  if (size > 1024 * 1024) return `${(size / 1024 / 1024).toFixed(1)} MB`
  if (size > 1024) return `${(size / 1024).toFixed(0)} kB`
  return `${size} B`
}

function SubagentRow({ id, path, title, status, cost }: {
  id: string
  path: string
  title: string | null
  status: string
  cost: number
}) {
  const [open, setOpen] = useState(false)
  const [messages, setMessages] = useState<Message[] | null>(null)
  const [loading, setLoading] = useState(false)

  const toggle = async () => {
    const next = !open
    setOpen(next)
    if (next && messages === null) {
      setLoading(true)
      try {
        const page = await api.subagents.messages(id)
        setMessages(page.items)
      } catch {
        setMessages([])
      }
      setLoading(false)
    }
  }

  return (
    <div className="subagent">
      <button className="subagent-head" type="button" onClick={toggle}>
        <span className="subagent-path">{path}</span>
        <span className="subagent-title">{title ?? 'subagent'}</span>
        <span className="muted small mono-cost">{cost > 0 ? money(creditsToDollars(cost)) : '—'}</span>
        <Icon name="chevron" size={13} style={{ transform: open ? 'rotate(90deg)' : 'none' }} />
      </button>
      <div className="subagent-status">
        <StatusPill status={status === 'done' ? 'idle' : (status as never)} small />
      </div>
      {open ? (
        <div className="subagent-log">
          {loading ? <span className="muted small">Loading…</span> : null}
          {messages?.length
            ? messages.slice(-8).map((message) => (
                <div key={message.id} className="subagent-line">
                  <span className="subagent-source">{message.source}</span>
                  <span className="subagent-text">{message.text.slice(0, 240)}</span>
                </div>
              ))
            : !loading
              ? <span className="muted small">No messages yet.</span>
              : null}
        </div>
      ) : null}
    </div>
  )
}

export function ThreadInspector({ threadId }: { threadId: string }) {
  const [tab, setTab] = useState<Tab>('subagents')
  const subagents = useStore((state) => state.subagents[threadId] ?? NO_SUBAGENTS)
  const attachments = useStore((state) => state.attachments[threadId] ?? NO_FILES)
  const thread = useStore((state) => state.threads.find((item) => item.id === threadId) ?? null)
  const download = useStore((state) => state.downloadAttachment)
  const close = useStore((state) => state.toggleInspector)

  return (
    <aside className="inspector">
      <div className="inspector-head">
        <div className="inspector-tabs">
          {(['subagents', 'files', 'info'] as Tab[]).map((entry) => (
            <button
              key={entry}
              type="button"
              className={`inspector-tab${tab === entry ? ' inspector-tab-on' : ''}`}
              onClick={() => setTab(entry)}
            >
              {entry === 'subagents' ? `Subagents${subagents.length ? ` ${subagents.length}` : ''}` : null}
              {entry === 'files' ? `Files${attachments.length ? ` ${attachments.length}` : ''}` : null}
              {entry === 'info' ? 'Info' : null}
            </button>
          ))}
        </div>
        <button className="icon-button" type="button" onClick={() => close(false)} title="Hide panel">
          <Icon name="x" size={14} />
        </button>
      </div>

      <div className="inspector-body">
        {tab === 'subagents' ? (
          subagents.length ? (
            subagents.map((subagent) => (
              <SubagentRow
                key={subagent.id}
                id={subagent.id}
                path={subagent.subagentPath}
                title={subagent.title}
                status={subagent.status}
                cost={subagent.usage?.totalCredits ?? 0}
              />
            ))
          ) : (
            <div className="inspect-note">No subagents yet. Ask the agent to fan out and they will appear here.</div>
          )
        ) : null}

        {tab === 'files' ? (
          attachments.length ? (
            attachments.map((file) => (
              <div className="file-row" key={`${file.messageId}-${file.id}`}>
                <span className="file-icon">
                  <Icon name="file" size={15} />
                </span>
                <div className="file-meta">
                  <span className="file-name" title={file.name}>
                    {file.name}
                  </span>
                  <span className="muted small">
                    {bytes(file.sizeBytes)} · {file.source} · {relativeTime(file.createdAt)}
                  </span>
                </div>
                <button
                  className="icon-button"
                  type="button"
                  title="Save to Downloads"
                  onClick={() => void download(threadId, file.id, file.name)}
                >
                  <Icon name="arrow" size={14} style={{ transform: 'rotate(90deg)' }} />
                </button>
              </div>
            ))
          ) : (
            <div className="inspect-note">No files on this thread yet.</div>
          )
        ) : null}

        {tab === 'info' ? (
          <div className="info-list">
            <div className="info-row">
              <span className="field-label">Status</span>
              {thread ? <StatusPill status={thread.status} small /> : <span>—</span>}
            </div>
            <div className="info-row">
              <span className="field-label">Model</span>
              <span className="mono-list">{thread?.lastModelId ?? 'default'}</span>
            </div>
            <div className="info-row">
              <span className="field-label">Spend</span>
              <span className="mono-list">{money(creditsToDollars(thread?.usage?.totalCredits ?? 0))}</span>
            </div>
            <div className="info-row">
              <span className="field-label">Project</span>
              <span className="mono-list">{thread?.projectId ?? 'none'}</span>
            </div>
            <div className="info-row">
              <span className="field-label">Thread</span>
              <span className="mono-list" title={threadId}>
                {threadId}
              </span>
            </div>
            <div className="info-row">
              <span className="field-label">Created</span>
              <span className="mono-list">{thread ? relativeTime(thread.createdAt) : '—'}</span>
            </div>
            <div className="info-row">
              <span className="field-label">Updated</span>
              <span className="mono-list">{thread ? relativeTime(thread.updatedAt) : '—'}</span>
            </div>
          </div>
        ) : null}
      </div>
    </aside>
  )
}
