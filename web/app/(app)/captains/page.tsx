'use client'

import { useEffect, useState } from 'react'
import { useApp } from '@/lib/store'
import { creditsToDollars } from '@/lib/types'
import { money, relativeTime } from '@/lib/format'
import { Icon } from '@/components/Icon'
import { EmptyState, Page, PageHead } from '@/components/ui'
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

  useEffect(() => {
    void load()
  }, [load])

  const submit = async () => {
    if (!name.trim() || busy) return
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
    <Page>
      <PageHead
        title="Captains"
        sub="A Captain runs a crew of builds and only surfaces what needs you."
        actions={
          <>
            <button className="btn" onClick={() => void load()} type="button">
              <Icon name="refresh" size={13} />
              Refresh
            </button>
            <button className="btn btn-primary" onClick={() => setOpen((value) => !value)} type="button">
              <Icon name="plus" size={13} />
              New captain
            </button>
          </>
        }
      />

      {open ? (
        <div className="panel" style={{ marginBottom: 12 }}>
          <div className="panel-head">
            <h2>New captain</h2>
            <span className="faint tiny">one per mission</span>
          </div>
          <div className="form-grid">
            <label className="field">
              <span className="field-label">Name</span>
              <input className="input" value={name} onChange={(event) => setName(event.target.value)} placeholder="Ledger shipping captain" />
            </label>
            <label className="field">
              <span className="field-label">Project</span>
              <select className="select" value={projectId} onChange={(event) => setProjectId(event.target.value)}>
                <option value="">No project</option>
                {projects.map((project) => (
                  <option key={project.id} value={project.id}>
                    {project.name}
                  </option>
                ))}
              </select>
            </label>
            <label className="field field-wide">
              <span className="field-label">Brief</span>
              <textarea className="textarea" rows={3} value={brief} onChange={(event) => setBrief(event.target.value)} />
            </label>
          </div>
          <div className="form-actions">
            <button className="btn btn-primary" type="button" onClick={submit} disabled={!name.trim() || busy}>
              {busy ? 'Creating…' : 'Create captain'}
            </button>
            <button className="btn" type="button" onClick={() => setOpen(false)}>
              Cancel
            </button>
          </div>
        </div>
      ) : null}

      <div className="list">
        {captains.map((captain: any) => {
          const isOpen = expanded === captain.id
          const members: any[] = crew[captain.id] ?? []
          const cost = creditsToDollars(captain.usage?.totalCredits ?? 0)
          return (
            <div key={captain.id}>
              <button
                className="list-row"
                type="button"
                onClick={() => {
                  const next = isOpen ? null : captain.id
                  setExpanded(next)
                  if (next) void loadCrew(captain.id)
                }}
                aria-expanded={isOpen}
              >
                <span className="build-avatar">
                  <Icon name="users" size={11} />
                </span>
                <span className="list-main">
                  <span className="list-title">{captain.title ?? captain.name ?? 'Captain'}</span>
                  <span className="list-sub">
                    {members.length || captain.crewCount || 0} crew · {money(cost)} spent
                  </span>
                </span>
                <span className="list-meta">
                  <span className="tiny faint">{relativeTime(captain.lastActivityAt ?? captain.updatedAt)}</span>
                  {captain.status ? <StatusPill status={captain.status} /> : null}
                  <Icon name="chev" size={11} style={{ transform: isOpen ? 'rotate(90deg)' : 'none' }} />
                </span>
              </button>
              {isOpen ? (
                <div style={{ padding: '4px 16px 10px 44px' }}>
                  {members.length ? (
                    members.map((member: any) => (
                      <div className="row-between" key={member.id} style={{ padding: '4px 0', borderBottom: '1px dashed var(--line)' }}>
                        <span className="truncate small">{member.title ?? member.id}</span>
                        <button className="btn btn-sm btn-ghost" type="button" onClick={() => void removeCrew(captain.id, member.id)}>
                          <Icon name="x" size={11} />
                          Remove
                        </button>
                      </div>
                    ))
                  ) : (
                    <span className="faint tiny">No crew fields returned for this captain.</span>
                  )}
                </div>
              ) : null}
            </div>
          )
        })}
        {!captains.length ? (
          <EmptyState
            title="No captains yet"
            body="A Captain runs a crew of builds and only surfaces what needs you."
            icon="users"
            action={
              <button className="btn btn-primary" type="button" onClick={() => setOpen(true)}>
                <Icon name="plus" size={13} />
                New captain
              </button>
            }
          />
        ) : null}
      </div>
    </Page>
  )
}
