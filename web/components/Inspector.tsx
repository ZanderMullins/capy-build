'use client'

import { useState } from 'react'
import { api } from '@/lib/api'
import { creditsToDollars } from '@/lib/types'
import { bytes, money, relativeTime } from '@/lib/format'
import { selectors, useApp } from '@/lib/store'
import type { Message } from '@/lib/types'
import { Icon } from './Icon'
import { StatusPill } from './StatusPill'

type Tab = 'subagents' | 'files' | 'info'

function SubagentRow({ id, path, title, status, cost }: { id: string; path: string; title: string | null; status: string; cost: number }) {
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
    <div className="tool-row" data-open={open} style={{ marginBottom: 4 }}>
      <button className="tool-head" type="button" onClick={() => void toggle()} aria-expanded={open}>
        <Icon name="chev" size={10} className="tool-chev" />
        <span className="mono">{path}</span>
        <span className="tool-summary">{title ?? 'subagent'}</span>
        <span className="faint tiny mono">{cost > 0 ? money(creditsToDollars(cost)) : '—'}</span>
        <StatusPill status={(status === 'done' ? 'idle' : status) as never} showLabel={false} />
      </button>
      {open ? (
        <div className="tool-detail">
          {loading ? 'Loading…' : null}
          {messages?.length
            ? messages.slice(-8).map((message) => (
                <div key={message.id} style={{ marginBottom: 6 }}>
                  <span className="faint">{message.source}</span> {message.text.slice(0, 400)}
                </div>
              ))
            : !loading
              ? 'No messages yet.'
              : null}
        </div>
      ) : null}
    </div>
  )
}

export function Inspector({ threadId }: { threadId: string }) {
  const [tab, setTab] = useState<Tab>('subagents')
  const subagents = useApp(selectors.subagents(threadId))
  const attachments = useApp(selectors.attachments(threadId))
  const thread = useApp((state) => state.threads.find((item) => item.id === threadId) ?? null)
  const toggleInspector = useApp((state) => state.toggleInspector)

  return (
    <aside className="inspector" aria-label="Build details">
      <div className="inspector-head" role="tablist">
        {(
          [
            ['subagents', `Subagents${subagents.length ? ` ${subagents.length}` : ''}`],
            ['files', `Files${attachments.length ? ` ${attachments.length}` : ''}`],
            ['info', 'Info'],
          ] as Array<[Tab, string]>
        ).map(([id, label]) => (
          <button
            key={id}
            type="button"
            className="insp-tab"
            role="tab"
            aria-selected={tab === id}
            onClick={() => setTab(id)}
          >
            {label}
          </button>
        ))}
        <button
          className="btn-icon"
          style={{ marginLeft: 'auto' }}
          type="button"
          onClick={() => toggleInspector(false)}
          title="Hide panel"
          aria-label="Hide panel"
        >
          <Icon name="x" size={13} />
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
            <div className="insp-note">No subagents. Ask the agent to fan out and they appear here.</div>
          )
        ) : null}

        {tab === 'files' ? (
          attachments.length ? (
            attachments.map((file) => (
              <div className="insp-row" key={`${file.messageId}-${file.id}`}>
                <Icon name="file" size={14} />
                <div className="stack grow" style={{ gap: 0, minWidth: 0 }}>
                  <span className="truncate">{file.name}</span>
                  <span className="faint tiny">
                    {bytes(file.sizeBytes)} · {file.source} · {relativeTime(file.createdAt)}
                  </span>
                </div>
                <a
                  className="btn-icon"
                  href={api.attachments.downloadUrl(threadId, file.id)}
                  download={file.name}
                  title="Download"
                  aria-label={`Download ${file.name}`}
                >
                  <Icon name="arrow-down" size={13} />
                </a>
              </div>
            ))
          ) : (
            <div className="insp-note">No files on this build yet.</div>
          )
        ) : null}

        {tab === 'info' ? (
          <div>
            <div className="info-row">
              <span className="field-label">Status</span>
              {thread ? <StatusPill status={thread.status} /> : <span>—</span>}
            </div>
            <div className="info-row">
              <span className="field-label">Model</span>
              <span className="mono">{thread?.lastModelId ?? 'default'}</span>
            </div>
            <div className="info-row">
              <span className="field-label">Spend</span>
              <span className="mono">{money(creditsToDollars(thread?.usage?.totalCredits ?? 0))}</span>
            </div>
            <div className="info-row">
              <span className="field-label">Project</span>
              <span className="mono truncate">{thread?.projectId ?? 'none'}</span>
            </div>
            <div className="info-row">
              <span className="field-label">Build id</span>
              <span className="mono truncate" title={threadId}>
                {threadId}
              </span>
            </div>
            <div className="info-row">
              <span className="field-label">Updated</span>
              <span className="mono">{thread ? relativeTime(thread.updatedAt) : '—'}</span>
            </div>
          </div>
        ) : null}
      </div>
    </aside>
  )
}
