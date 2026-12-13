'use client'

import { useState } from 'react'
import { useApp } from '@/lib/store'
import { creditsToDollars } from '@/lib/types'
import { money, relativeTime } from '@/lib/format'
import { Icon } from '@/components/Icon'
import { CapyFaceImg } from '@/components/Brand'
import { StatusPill } from '@/components/StatusPill'

export default function CaptainsPage() {
  const captains = useApp((state) => state.captains)
  const projects = useApp((state) => state.projects)
  const load = useApp((state) => state.loadCaptains)
  const create = useApp((state) => state.createCaptain)
  const crew = useApp((state) => state.crew)
  const loadCrew = useApp((state) => state.loadCrew)
  const removeCrew = useApp((state) => state.removeCrew)
  const [expanded, setExpanded] = useState<string | null>(null)
  const [open, setOpen] = useState(false)
  const [name, setName] = useState('')
  const [brief, setBrief] = useState('')
  const [projectId, setProjectId] = useState('')
  const [busy, setBusy] = useState(false)

  const submit = async () => {
    if (!name.trim()) return
    setBusy(true)
    const ok = await create({ name: name.trim(), brief: brief.trim() || undefined, projectId: projectId || undefined })
    setBusy(false)
    if (ok) {
      setOpen(false)
      setName('')
      setBrief('')
    }
  }

  return (
    <section className="page">
      <header className="page-head">
        <div>
          <h1>Captains</h1>
          <p className="muted">
            A Captain is a long-lived orchestrator: it runs a crew of builds and only surfaces what needs you.
          </p>
        </div>
        <div className="page-actions">
          <button className="ghost-button" onClick={() => void load()} type="button">
            <Icon name="refresh" size={15} />
            Refresh
          </button>
          <button className="primary-button" onClick={() => setOpen((value) => !value)} type="button">
            <Icon name="plus" size={15} />
            New captain
          </button>
        </div>
      </header>

      {open ? (
        <div className="panel">
          <div className="panel-head">
            <h2>New captain</h2>
            <span className="muted small">one per mission</span>
          </div>
          <div className="form-grid">
            <label className="field">
              <span className="field-label">Name</span>
              <input value={name} onChange={(event) => setName(event.target.value)} placeholder="Shipping captain" />
            </label>
            <label className="field">
              <span className="field-label">Project</span>
              <select value={projectId} onChange={(event) => setProjectId(event.target.value)}>
                <option value="">No project</option>
                {projects.map((project) => (
                  <option key={project.id} value={project.id}>
                    {project.name} ({project.code})
                  </option>
                ))}
              </select>
            </label>
            <label className="field field-wide">
              <span className="field-label">Brief</span>
              <textarea
                rows={3}
                value={brief}
                onChange={(event) => setBrief(event.target.value)}
                placeholder="What should this Captain own, and what should it start on?"
              />
            </label>
          </div>
          <div className="page-actions">
            <button className="primary-button" onClick={submit} disabled={!name.trim() || busy} type="button">
              <Icon name="users" size={15} />
              {busy ? 'Creating…' : 'Create captain'}
            </button>
          </div>
        </div>
      ) : null}

      <div className="card-grid">
        {captains.map((captain) => (
          <article className="card" key={captain.id}>
            <div className="card-head">
              <div className="captain-head">
                <span className="capy-avatar captain-avatar">
                  <CapyFaceImg face="captain" size={30} />
                </span>
                <div>
                  <h3>{captain.title ?? 'Captain'}</h3>
                  <div className="card-meta">
                    {captain.status ? <StatusPill status={captain.status} small /> : null}
                    <span className="muted small">
                      {money(creditsToDollars(captain.usage?.totalCredits ?? 0))}
                    </span>
                    <span className="muted small">{relativeTime(captain.updatedAt)}</span>
                  </div>
                </div>
              </div>
            </div>
            {expanded === captain.id ? (
              <div className="card-detail">
                <div className="detail-line">
                  <span className="field-label">Crew</span>
                  <span className="muted small">{crew[captain.id]?.length ?? 0} threads</span>
                </div>
                {(crew[captain.id] ?? []).map((thread: any) => (
                  <div className="crew-row" key={thread.id}>
                    <a href={`/builds/${thread.id}`}>{thread.title ?? thread.id}</a>
                    <button
                      type="button"
                      className="icon-button"
                      title="Remove from crew"
                      onClick={() => void removeCrew(captain.id, thread.id)}
                    >
                      <Icon name="x" size={12} />
                    </button>
                  </div>
                ))}
                {!(crew[captain.id] ?? []).length ? <span className="muted small">No crew threads yet.</span> : null}
              </div>
            ) : null}

            <div className="card-actions">
              <a className="ghost-button" href={`/builds/${captain.id}`}>
                <Icon name="layers" size={14} />
                Open
              </a>
              <button
                className="ghost-button"
                type="button"
                onClick={() => {
                  const next = expanded === captain.id ? null : captain.id
                  setExpanded(next)
                  if (next) void loadCrew(captain.id)
                }}
              >
                <Icon name="users" size={14} />
                Crew
              </button>
            </div>
          </article>
        ))}
        {!captains.length ? (
          <div className="list-note">
            <p>No Captains yet.</p>
            <p className="muted small">A Captain is how you hand a whole roadmap to Capy.</p>
          </div>
        ) : null}
      </div>
    </section>
  )
}
