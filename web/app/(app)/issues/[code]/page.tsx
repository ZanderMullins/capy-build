'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { useParams } from 'next/navigation'
import { useApp } from '@/lib/store'
import { relativeTime } from '@/lib/format'
import { Icon } from '@/components/Icon'
import { Page } from '@/components/ui'

export default function IssueDetailPage() {
  const params = useParams<{ code: string }>()
  const code = params.code
  const detail = useApp((state) => state.issueDetail)
  const comments = useApp((state) => state.issueComments)
  const timeline = useApp((state) => state.issueTimeline)
  const states = useApp((state) => state.issueStates)
  const openIssue = useApp((state) => state.openIssue)
  const clearIssue = useApp((state) => state.clearIssue)
  const addComment = useApp((state) => state.addIssueComment)
  const updateState = useApp((state) => state.updateIssueState)
  const [draft, setDraft] = useState('')
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    void openIssue(code)
    return () => clearIssue()
  }, [code, openIssue, clearIssue])

  if (!detail) {
    return (
      <Page>
        <div className="sk-block">
          <span className="sk" style={{ width: 160, height: 10 }} />
          <span className="sk" style={{ width: '48%', height: 18 }} />
          <span className="sk" style={{ width: '80%' }} />
        </div>
      </Page>
    )
  }

  const comment = async () => {
    if (!draft.trim() || busy) return
    setBusy(true)
    await addComment(detail.code, draft.trim())
    setDraft('')
    setBusy(false)
  }

  return (
    <Page>
      <div className="crumbs">
        <Link href="/issues">Issues</Link>
        <span>/</span>
        <span className="here">{detail.code}</span>
      </div>

      <div className="split">
        <div className="split-main" style={{ overflowY: 'auto' }}>
          <div className="page-head" style={{ marginBottom: 12 }}>
            <div className="page-title">
              <h1 style={{ fontSize: 'var(--fs-lg)' }}>{detail.title}</h1>
              <div className="row" style={{ gap: 6 }}>
                <span className="chip chip-mono">{detail.code}</span>
                {detail.state?.name ? <span className="chip">{detail.state.name}</span> : null}
                <span className={`prio prio-${detail.priority ?? 'normal'}`}>{detail.priority ?? 'normal'}</span>
              </div>
            </div>
            <div className="page-actions">
              <Link className="btn" href="/issues">
                <Icon name="chevron-left" size={13} />
                Back
              </Link>
            </div>
          </div>

          <div className="panel">
            <div className="panel-head">
              <h2>Description</h2>
            </div>
            <div className="panel-body">
              <p className="issue-desc">
                {detail.description ?? 'No description yet. Add context so a build can act on it.'}
              </p>
            </div>
          </div>

          <div className="panel">
            <div className="panel-head">
              <h2>Comments</h2>
              <span className="faint tiny">{comments.length}</span>
            </div>
            <div className="panel-body stack" style={{ gap: 8 }}>
              {comments.map((entry: any) => (
                <div className="comment" key={entry.id}>
                  <div className="row-between">
                    <strong>{entry.author?.name ?? 'someone'}</strong>
                    <span className="faint tiny">{relativeTime(entry.createdAt)}</span>
                  </div>
                  <span style={{ color: 'var(--dim)' }}>{entry.body}</span>
                </div>
              ))}
              {!comments.length ? <p className="faint small">No comments yet.</p> : null}
              <textarea
                className="textarea"
                rows={3}
                value={draft}
                placeholder="Leave a comment for the build that picks this up"
                onChange={(event) => setDraft(event.target.value)}
                onKeyDown={(event) => {
                  if (event.key === 'Enter' && (event.metaKey || event.ctrlKey)) void comment()
                }}
              />
              <div className="row">
                <button className="btn btn-primary" type="button" onClick={comment} disabled={!draft.trim() || busy}>
                  <Icon name="send" size={13} />
                  {busy ? 'Sending…' : 'Comment'}
                </button>
                <span className="faint tiny">⌘↵ to send</span>
              </div>
            </div>
          </div>
        </div>

        <aside className="split-side">
          <div className="issue-detail">
            <div className="issue-detail-head">
              <span className="field-label">Properties</span>
            </div>
            <div className="issue-detail-body">
              <label className="field">
                <span className="field-label">State</span>
                <select
                  className="select"
                  value={detail.state?.id ?? ''}
                  onChange={(event) => void updateState(detail.code, event.target.value)}
                >
                  {states.map((state) => (
                    <option key={state.id} value={state.id}>
                      {state.name}
                    </option>
                  ))}
                </select>
              </label>

              <dl className="ctx-grid">
                <dt>Priority</dt>
                <dd>{detail.priority ?? 'normal'}</dd>
                <dt>Project</dt>
                <dd className="truncate">{detail.projectId ?? 'none'}</dd>
                <dt>Issue</dt>
                <dd className="mono">{detail.code}</dd>
                <dt>Due</dt>
                <dd>{detail.dueAt ? new Date(detail.dueAt).toLocaleDateString() : '—'}</dd>
              </dl>

              <div>
                <span className="field-label">Timeline</span>
                <div className="stack" style={{ gap: 0, marginTop: 4 }}>
                  {timeline.slice(0, 10).map((event: any) => (
                    <div className="timeline-row" key={event.id}>
                      <span>{String(event.kind ?? '').replace(/_/g, ' ')}</span>
                      <span className="faint tiny">
                        {event.actor?.name ? `${event.actor.name} · ` : ''}
                        {relativeTime(event.createdAt)}
                      </span>
                    </div>
                  ))}
                  {!timeline.length ? <span className="faint tiny">No timeline events.</span> : null}
                </div>
              </div>
            </div>
          </div>
        </aside>
      </div>
    </Page>
  )
}
