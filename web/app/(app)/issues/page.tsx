'use client'

import { useEffect, useMemo, useState } from 'react'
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
  const [open, setOpen] = useState(false)
  const [title, setTitle] = useState('')
  const [description, setDescription] = useState('')
  const [priority, setPriority] = useState<string>('normal')
  const [projectId, setProjectId] = useState('')
  const [filter, setFilter] = useState<'open' | 'all'>('open')
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    if (!projectId && projects.length) setProjectId(projects[0].id)
  }, [projects, projectId])

  const visible = useMemo(() => {
    if (filter === 'all') return issues
    return issues.filter((issue) => issue.state?.type !== 'closed')
  }, [issues, filter])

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
          <p className="muted">The work that each build delivers, tracked in the same project the build runs in.</p>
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
              <input value={title} onChange={(event) => setTitle(event.target.value)} placeholder="Invoice totals parse as zero when the row ends with a dash" />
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
        {(['open', 'all'] as const).map((entry) => (
          <button
            key={entry}
            type="button"
            className={`filter${filter === entry ? ' filter-on' : ''}`}
            onClick={() => setFilter(entry)}
          >
            {entry === 'open' ? `Open (${visible.length})` : `All (${issues.length})`}
          </button>
        ))}
        <span className="muted small installed-count">{issues.length} tracked</span>
      </div>

      <div className="addon-list">
        {visible.map((issue) => (
          <button key={issue.id} className="issue-row" type="button">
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
    </section>
  )
}
