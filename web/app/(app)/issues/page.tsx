'use client'

import { useEffect, useMemo, useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useApp } from '@/lib/store'
import { relativeTime } from '@/lib/format'
import { EmptyState, Page, PageHead, Segmented, SearchBox, useListKeys } from '@/components/ui'
import { Icon } from '@/components/Icon'
import { RowSkeleton } from '@/components/Skeleton'

const PRIORITIES = ['urgent', 'high', 'normal', 'low'] as const

export default function IssuesPage() {
  const router = useRouter()
  const issues = useApp((state) => state.issues)
  const states = useApp((state) => state.issueStates)
  const projects = useApp((state) => state.projects)
  const load = useApp((state) => state.loadIssues)
  const create = useApp((state) => state.createIssue)

  const [filter, setFilter] = useState<'open' | 'all'>('open')
  const [query, setQuery] = useState('')
  const [priority, setPriority] = useState<string>('all')
  const [open, setOpen] = useState(false)
  const [title, setTitle] = useState('')
  const [description, setDescription] = useState('')
  const [level, setLevel] = useState<string>('normal')
  const [projectId, setProjectId] = useState('')
  const [busy, setBusy] = useState(false)
  const [touched, setTouched] = useState(false)

  useEffect(() => {
    if (new URLSearchParams(window.location.search).get('new') === '1') setOpen(true)
    void load()
  }, [load])

  useEffect(() => {
    if (!projectId && projects.length) setProjectId(projects[0].id)
  }, [projects, projectId])

  const rows = useMemo(() => {
    const needle = query.trim().toLowerCase()
    return issues
      .filter((issue) => (filter === 'all' ? true : issue.state?.type !== 'closed'))
      .filter((issue) => (priority === 'all' ? true : issue.priority === priority))
      .filter(
        (issue) =>
          !needle ||
          issue.title.toLowerCase().includes(needle) ||
          issue.code.toLowerCase().includes(needle),
      )
      .sort((a, b) => {
        const rank = { urgent: 0, high: 1, normal: 2, low: 3 } as Record<string, number>
        return (rank[a.priority ?? 'normal'] ?? 2) - (rank[b.priority ?? 'normal'] ?? 2)
      })
  }, [issues, filter, priority, query])

  const { activeIndex, setActiveIndex } = useListKeys(rows.length, (index) => {
    const issue = rows[index]
    if (issue) router.push(`/issues/${issue.code}`)
  })

  const ready = Boolean(projectId && title.trim().length > 3)
  const submit = async () => {
    setTouched(true)
    if (!ready) return
    setBusy(true)
    const ok = await create({
      projectId,
      title: title.trim(),
      description: description.trim() || undefined,
      priority: level,
    })
    setBusy(false)
    if (ok) {
      setOpen(false)
      setTitle('')
      setDescription('')
      setTouched(false)
    }
  }

  const openCount = issues.filter((issue) => issue.state?.type !== 'closed').length

  return (
    <Page>
      <PageHead
        title="Issues"
        sub="The work each build delivers, tracked in the project the build runs in."
        actions={
          <>
            <button className="btn" type="button" onClick={() => void load()}>
              <Icon name="refresh" size={14} />
              Refresh
            </button>
            <button className="btn btn-primary" type="button" onClick={() => setOpen((value) => !value)}>
              <Icon name="plus" size={14} />
              New issue
            </button>
          </>
        }
      />

      {open ? (
        <div className="panel" style={{ marginBottom: 12 }}>
          <div className="panel-head">
            <h2>New issue</h2>
            <span className="faint tiny">{states.length} states available</span>
          </div>
          <div className="form-grid">
            <label className="field">
              <span className="field-label">Project</span>
              <select className="select" value={projectId} onChange={(event) => setProjectId(event.target.value)}>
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
              <select className="select" value={level} onChange={(event) => setLevel(event.target.value)}>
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
                className="input"
                value={title}
                aria-invalid={Boolean(touched && title.trim().length <= 3)}
                onChange={(event) => setTitle(event.target.value)}
                placeholder="Invoice totals parse as zero when the row ends with a dash"
              />
              {touched && title.trim().length <= 3 ? (
                <span className="field-error">A title needs at least four characters.</span>
              ) : null}
            </label>
            <label className="field field-wide">
              <span className="field-label">Description</span>
              <textarea
                className="textarea"
                rows={3}
                value={description}
                onChange={(event) => setDescription(event.target.value)}
                placeholder="What happens, what should happen, and how to reproduce it."
              />
            </label>
          </div>
          <div className="form-actions">
            <button className="btn btn-primary" onClick={submit} disabled={busy} type="button">
              <Icon name="clipboard" size={14} />
              {busy ? 'Creating…' : 'Create issue'}
            </button>
            <button className="btn" onClick={() => setOpen(false)} type="button">
              Cancel
            </button>
            <span className="grow" />
            <span className="faint tiny">{ready ? 'Ready' : 'Pick a project and write a title'}</span>
          </div>
        </div>
      ) : null}

      <div className="toolbar">
        <Segmented
          label="Filter issues"
          value={filter}
          onChange={setFilter}
          options={[
            { id: 'open', label: 'Open', count: openCount },
            { id: 'all', label: 'All', count: issues.length },
          ]}
        />
        <SearchBox value={query} onChange={setQuery} placeholder="Search issues" />
        <span className="toolbar-spacer" />
        <label className="row tiny faint" style={{ gap: 6 }}>
          Priority
          <select className="select input-sm" value={priority} onChange={(event) => setPriority(event.target.value)}>
            <option value="all">Any</option>
            {PRIORITIES.map((value) => (
              <option key={value} value={value}>
                {value}
              </option>
            ))}
          </select>
        </label>
      </div>

      <div className="data-table issues">
        <div className="data-head">
          <span>Code</span>
          <span>Title</span>
          <span>Priority</span>
          <span>State</span>
          <span style={{ textAlign: 'right' }}>Updated</span>
        </div>
        {!issues.length ? <RowSkeleton rows={4} /> : null}
        {rows.map((issue, index) => (
          <Link
            key={issue.id}
            href={`/issues/${issue.code}`}
            className="data-row"
            data-list-index={index}
            data-active={index === activeIndex}
            onMouseEnter={() => setActiveIndex(index)}
          >
            <span className="cell-code">{issue.code}</span>
            <span className="list-main">
              <span className="list-title">{issue.title}</span>
              <span className="list-sub">
                <span>
                  {projects.find((project) => project.id === issue.projectId)?.name ?? 'No project'}
                </span>
                {issue.assignees?.length ? (
                  <>
                    <span className="sep" />
                    <span>{issue.assignees[0]?.name ?? 'assigned'}</span>
                  </>
                ) : null}
              </span>
            </span>
            <span className={`prio prio-${issue.priority ?? 'normal'}`}>
              <span className="dot" style={{ background: 'currentColor' }} />
              {issue.priority ?? 'normal'}
            </span>
            <span>
              <span
                className="state-chip"
                data-type={issue.state?.type === 'closed' ? 'closed' : (issue.state?.name ?? '').toLowerCase() === 'in progress' ? 'started' : 'open'}
              >
                <span className="dot" />
                {issue.state?.name ?? 'open'}
              </span>
            </span>
            <span className="cell-when">{issue.updatedAt ? relativeTime(issue.updatedAt) : '—'}</span>
          </Link>
        ))}
        {!issues.length ? null : null}
        {issues.length > 0 && !rows.length ? (
          <EmptyState title="No issues in view" body="Clear the filter or raise a new issue." icon="clipboard" />
        ) : null}
      </div>
    </Page>
  )
}
