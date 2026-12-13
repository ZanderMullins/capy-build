'use client'

import { useEffect, useState } from 'react'
import { useApp } from '@/lib/store'
import type { AutomationTrigger } from '@/lib/types'
import { Icon } from '@/components/Icon'
import { EmptyState, Page, PageHead, SearchBox } from '@/components/ui'

const TEMPLATES = [
  {
    id: 'standup',
    name: 'Morning standup',
    prompt:
      'Review every build from the last day. Report what shipped with links, what is blocked, what needs a human decision, and total spend by thread. Keep it under 200 words.',
    cron: '0 8 * * *',
  },
  {
    id: 'nightly-tests',
    name: 'Nightly test sweep',
    prompt:
      'Run the full test suite and production build. If anything fails, open a thread with the failing output and the smallest fix. Report the result either way.',
    cron: '0 2 * * *',
  },
  {
    id: 'debt',
    name: 'Friday debt pass',
    prompt:
      'Find the three riskiest spots in this repository — missing tests around recent changes, duplicated logic, and anything that breaks on a dependency bump. Propose fixes, do not ship them.',
    cron: '0 16 * * 5',
  },
]

const triggerLabel = (trigger: AutomationTrigger): string =>
  trigger.type === 'schedule'
    ? `${trigger.cron} · ${trigger.timezone}`
    : trigger.type === 'github'
      ? `github · ${trigger.event}`
      : 'incoming webhook'

export default function AutomationsPage() {
  const automations = useApp((state) => state.automations)
  const projects = useApp((state) => state.projects)
  const create = useApp((state) => state.createAutomation)
  const load = useApp((state) => state.loadAutomations)
  const [open, setOpen] = useState(false)
  const [query, setQuery] = useState('')
  const [projectId, setProjectId] = useState('')
  const [name, setName] = useState('')
  const [prompt, setPrompt] = useState('')
  const [cron, setCron] = useState('0 8 * * *')
  const [timezone, setTimezone] = useState(Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC')
  const [busy, setBusy] = useState(false)
  const [touched, setTouched] = useState(false)

  useEffect(() => {
    void load()
  }, [load])

  useEffect(() => {
    if (!projectId && projects.length) setProjectId(projects[0].id)
  }, [projects, projectId])

  const cronValid = cron.trim().split(/\s+/).length === 5
  const ready = Boolean(projectId && name.trim() && prompt.trim().length > 10 && cronValid)

  const applyTemplate = (id: string) => {
    const template = TEMPLATES.find((entry) => entry.id === id)
    if (!template) return
    setName(template.name)
    setPrompt(template.prompt)
    setCron(template.cron)
  }

  const submit = async () => {
    setTouched(true)
    if (!ready) return
    setBusy(true)
    const ok = await create({
      projectId,
      name: name.trim(),
      description: 'Created in Capy Build',
      prompt: prompt.trim(),
      triggers: [{ type: 'schedule', cron: cron.trim(), timezone }],
    })
    setBusy(false)
    if (ok) {
      setOpen(false)
      setName('')
      setPrompt('')
      setTouched(false)
    }
  }

  const visible = automations.filter(
    (automation) => !query.trim() || automation.name.toLowerCase().includes(query.trim().toLowerCase()),
  )

  return (
    <Page>
      <PageHead
        title="Automations"
        sub="Scheduled work that starts a build on its own — standups, nightly sweeps, debt passes."
        actions={
          <>
            <button className="btn" onClick={() => void load()} type="button">
              <Icon name="refresh" size={14} />
              Refresh
            </button>
            <button className="btn btn-primary" type="button" onClick={() => setOpen((value) => !value)}>
              <Icon name="plus" size={14} />
              New automation
            </button>
          </>
        }
      />

      {!projects.length ? (
        <div className="banner banner-warn">Automations belong to a project. Create one in Capy and it will show up here.</div>
      ) : null}

      {open ? (
        <div className="panel" style={{ marginBottom: 12 }}>
          <div className="panel-head">
            <h2>New automation</h2>
            <span className="faint tiny">{timezone}</span>
          </div>
          <div style={{ padding: '0 16px' }}>
            <div className="row" style={{ gap: 6, flexWrap: 'wrap', padding: '8px 0' }}>
              <span className="faint tiny">Templates</span>
              {TEMPLATES.map((template) => (
                <button key={template.id} type="button" className="prompt-chip" onClick={() => applyTemplate(template.id)}>
                  {template.name}
                </button>
              ))}
            </div>
          </div>
          <div className="form-grid" style={{ paddingTop: 0 }}>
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
              <span className="field-label">Name</span>
              <input className="input" value={name} onChange={(event) => setName(event.target.value)} placeholder="Morning standup" />
            </label>
            <label className="field field-wide">
              <span className="field-label">Prompt</span>
              <textarea className="textarea" rows={4} value={prompt} onChange={(event) => setPrompt(event.target.value)} />
            </label>
            <label className="field">
              <span className="field-label">Schedule (cron)</span>
              <input
                className="input"
                value={cron}
                onChange={(event) => setCron(event.target.value)}
                spellCheck={false}
                aria-invalid={Boolean(touched && !cronValid)}
              />
              <span className={touched && !cronValid ? 'field-error' : 'field-hint'}>Five fields, in {timezone}</span>
            </label>
          </div>
          <div className="form-actions">
            <button className="btn btn-primary" onClick={submit} disabled={busy} type="button">
              <Icon name="clock" size={14} />
              {busy ? 'Creating…' : 'Create automation'}
            </button>
            <button className="btn" onClick={() => setOpen(false)} type="button">
              Cancel
            </button>
          </div>
        </div>
      ) : null}

      <div className="toolbar">
        <SearchBox value={query} onChange={setQuery} placeholder="Search automations" />
        <span className="toolbar-spacer" />
        <span className="faint tiny">{automations.length} total</span>
      </div>

      <div className="cards">
        {visible.map((automation) => (
          <article className="card" key={automation.id}>
            <div className="card-head">
              <div className="stack" style={{ gap: 2 }}>
                <h3>{automation.name}</h3>
                <div className="card-meta">
                  {automation.triggers.map((trigger, index) => (
                    <span className="chip chip-mono" key={index}>
                      {triggerLabel(trigger)}
                    </span>
                  ))}
                </div>
              </div>
              <span className="chip chip-good">
                <span className="dot dot-good" />
                enabled
              </span>
            </div>
            <p className="card-body">{automation.description ?? automation.prompt.slice(0, 160)}</p>
          </article>
        ))}
      </div>

      {!visible.length ? (
        <div className="list">
          <EmptyState
            title="No automations yet"
            body="Start from a template and a scheduled build appears on its cron."
            icon="clock"
            action={
              <button className="btn btn-primary" type="button" onClick={() => setOpen(true)}>
                <Icon name="plus" size={14} />
                New automation
              </button>
            }
          />
        </div>
      ) : null}
    </Page>
  )
}
