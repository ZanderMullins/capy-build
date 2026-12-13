'use client'

import { useEffect, useMemo, useState } from 'react'
import { createPortal } from 'react-dom'
import { useApp } from '@/lib/store'
import { relativeTime } from '@/lib/format'
import { Icon } from '@/components/Icon'

const PRIORITIES = ['urgent', 'high', 'normal', 'low'] as const

export default function IssuesPage() {
  const issues = useApp((state) => state.issues)
  const states = useApp((state) => state.issueStates)
  const projects = useApp((state) => state.projects)
  const load = useApp((state) => state.loadIssues)
  const create = useApp((state) => state.createIssue)
  const detail = useApp((state) => state.issueDetail)
  const comments = useApp((state) => state.issueComments)
  const openIssue = useApp((state) => state.openIssue)
  const addComment = useApp((state) => state.addIssueComment)
  const updateState = useApp((state) => state.updateIssueState)
  const clearDetail = useApp((state) => state.clearIssue)
  const timeline = useApp((state) => state.issueTimeline)

  const [open, setOpen] = useState(false)
  const [title, setTitle] = useState('')
  const [description, setDescription] = useState('')
  const [priority, setPriority] = useState<string>('normal')
  const [projectId, setProjectId] = useState('')
  const [filter, setFilter] = useState<'open' | 'all'>('open')
  const [busy, setBusy] = useState(false)
  const [draft, setDraft] = useState('')

  useEffect(() => {
    if (!projectId && projects.length) setProjectId(projects[0].id)
  }, [projects, projectId])

  const visible = useMemo(
    () => (filter === 'all' ? issues : issues.filter((issue) => issue.state?.type !== 'closed')),
    [issues, filter],
  )

  const ready = Boolean(projectId && title.trim())

  const submit = async () => {
    if (!ready) return
    setBusy(true)
    const ok = await create({ projectId, title: title.trim(), description: description.trim() || undefined, priority })
    setBusy(false)
    if (ok) {
      setOpen(false)
      setTitle('')
      setDescription('')
    }
  }

  return (
    <section className="page">
      <header className="page-head">
        <div>
          <h1>Issues</h1>
          <p className="muted">The work each build delivers, tracked in the project the build runs in.</p>
        </div>
        <div className="page-actions">
          <button className="ghost-button" onClick={() => void load()} type="button">
            <Icon name="refresh" size={15} />
            Refresh
          </button>
          <button className="primary-button" onClick={() => setOpen((current) => !current)} type="button">
            <Icon name="plus" size={15} />
            New issue
          </button>
        </div>
      </header>

      {open ? (
        <div className="panel">
          <div className="panel-head">
            <h2>New issue</h2>
            <span className="muted small">{states.length} states</span>
          </div>
          <div className="form-grid">
            <label className="field">
              <span className="field-label">Project</span>
              <select value={projectId} onChange={(event) => setProjectId(event.target.value)}>
                <option value="">Pick a project</option>
                {projects.map((project) => (
                  <option key={project.id} value={project.id}>
                    {project.name} ({project.code})
                  </option>
                ))}
              </select>
            </label>
            <label className="field">
              <span className="field-label">Priority</span>
              <select value={priority} onChange={(event) => setPriority(event.target.value)}>
                {PRIORITIES.map((value) => (
                  <option key={value} value={value}>
                    {value}
                  </option>
                ))}
              </select>
            </label>
            <label className="field field-wide">
              <span className="field-label">Title</span>
              <input
                value={title}
                onChange={(event) => setTitle(event.target.value)}
                placeholder="Invoice totals parse as zero when the row ends with a dash"
              />
            </label>
            <label className="field field-wide">
              <span className="field-label">Description</span>
              <textarea rows={3} value={description} onChange={(event) => setDescription(event.target.value)} />
            </label>
          </div>
          <div className="page-actions">
            <button className="primary-button" onClick={submit} disabled={!ready || busy} type="button">
              <Icon name="clipboard" size={15} />
              {busy ? 'Creating…' : 'Create issue'}
            </button>
            <button className="ghost-button" onClick={() => setOpen(false)} type="button">
              Cancel
            </button>
          </div>
        </div>
      ) : null}

      <div className="filter-row">
        <button
          type="button"
          className={`filter${filter === 'open' ? ' filter-on' : ''}`}
          onClick={() => setFilter('open')}
        >
          Open ({issues.filter((issue) => issue.state?.type !== 'closed').length})
        </button>
        <button
          type="button"
          className={`filter${filter === 'all' ? ' filter-on' : ''}`}
          onClick={() => setFilter('all')}
        >
          All ({issues.length})
        </button>
      </div>

      <div className="addon-list">
        {visible.map((issue) => (
          <button key={issue.id} className="issue-row" type="button" onClick={() => void openIssue(issue.code)}>
            <span className="issue-code">{issue.code}</span>
            <span>{issue.title}</span>
            <span className="muted small">{issue.priority ?? ''}</span>
            <span className="issue-state">{issue.state?.name ?? 'open'}</span>
          </button>
        ))}
        {!visible.length ? (
          <div className="list-note">
            <p>No issues yet.</p>
            <p className="muted small">Create one and ask a build to close it.</p>
          </div>
        ) : null}
      </div>

      {detail
        ? createPortal(
            <aside className="issue-drawer">
          <div className="inspector-head">
            <span className="mono-list">{detail.code}</span>
            <button className="icon-button" type="button" onClick={clearDetail} aria-label="Close">
              <Icon name="x" size={14} />
            </button>
          </div>
          <div className="issue-drawer-body">
            <h2 className="issue-drawer-title">{detail.title}</h2>
            <div className="card-meta">
              <span className="muted small">{detail.priority ?? 'normal'}</span>
              {detail.state?.name ? <span className="issue-state">{detail.state.name}</span> : null}
            </div>

            <label className="field">
              <span className="field-label">State</span>
              <select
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

            {detail.description ? <p className="issue-body">{detail.description}</p> : null}

            {timeline.length ? (
              <>
                <div className="group-label">Timeline</div>
                <div className="timeline">
                  {timeline.slice(0, 8).map((event: any) => (
                    <div className="timeline-row" key={event.id}>
                      <span className="timeline-kind">{String(event.kind ?? '').replace(/_/g, ' ')}</span>
                      <span className="muted small">
                        {event.actor?.name ? `${event.actor.name} · ` : ''}
                        {relativeTime(event.createdAt)}
                      </span>
                    </div>
                  ))}
                </div>
              </>
            ) : null}

            <div className="group-label">Comments</div>
            {comments.length ? (
              comments.map((comment: any) => (
                <div className="comment" key={comment.id}>
                  <div className="row-meta">
                    <span className="row-who">{comment.author?.name ?? 'someone'}</span>
                    <span className="row-time">{relativeTime(comment.createdAt)}</span>
                  </div>
                  <p>{comment.body}</p>
                </div>
              ))
            ) : (
              <p className="muted small">No comments yet.</p>
            )}

            <div className="field">
              <textarea rows={3} value={draft} placeholder="Leave a comment" onChange={(event) => setDraft(event.target.value)} />
              <button
                className="primary-button"
                type="button"
                disabled={!draft.trim()}
                onClick={async () => {
                  await addComment(detail.code, draft.trim())
                  setDraft('')
                }}
              >
                <Icon name="send" size={14} />
                Comment
              </button>
            </div>
          </div>
            </aside>,
            document.body,
          )
        : null}
    </section>
  )
}
