import { useMemo, useState } from 'react'
import type { AutomationTrigger } from '@shared/types'
import { useStore } from '../lib/store'
import { Icon } from '../components/Icon'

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
      'Find the three riskiest spots in this repository — missing tests around recent changes, duplicated logic, and anything that will break on a dependency bump. Propose fixes, do not ship them.',
    cron: '0 16 * * 5',
  },
]

function triggerLabel(trigger: AutomationTrigger): string {
  if (trigger.type === 'schedule') return `${trigger.cron} · ${trigger.timezone}`
  if (trigger.type === 'github') return `github · ${trigger.event}`
  return 'incoming webhook'
}

export function AutomationsView() {
  const automations = useStore((state) => state.automations)
  const projects = useStore((state) => state.projects)
  const create = useStore((state) => state.createAutomation)
  const load = useStore((state) => state.loadAutomations)
  const [open, setOpen] = useState(false)
  const [name, setName] = useState('')
  const [prompt, setPrompt] = useState('')
  const [cron, setCron] = useState('0 8 * * *')
  const [projectId, setProjectId] = useState('')
  const [busy, setBusy] = useState(false)

  const timezone = useMemo(() => Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC', [])
  const ready = Boolean(projectId && name.trim() && prompt.trim())

  const applyTemplate = (id: string) => {
    const template = TEMPLATES.find((entry) => entry.id === id)
    if (!template) return
    setName(template.name)
    setPrompt(template.prompt)
    setCron(template.cron)
    setOpen(true)
  }

  const submit = async () => {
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
    }
  }

  return (
    <section className="page">
      <header className="page-head">
        <div>
          <h1>Automations</h1>
          <p className="muted">
            Scheduled work that starts a build on its own — standups, nightly sweeps, dependency passes.
          </p>
        </div>
        <div className="page-actions">
          <button className="ghost-button" onClick={() => void load()} type="button">
            <Icon name="refresh" size={15} />
            Refresh
          </button>
          <button className="primary-button" onClick={() => setOpen((current) => !current)} type="button">
            <Icon name="plus" size={15} />
            New automation
          </button>
        </div>
      </header>

      {!projects.length ? (
        <div className="banner banner-warn">
          Automations belong to a project. Create one in Capy and it will show up here — this key can see none yet.
        </div>
      ) : null}

      {open ? (
        <div className="panel">
          <div className="panel-head">
            <h2>New automation</h2>
            <span className="muted small">{timezone}</span>
          </div>

          <div className="template-row">
            {TEMPLATES.map((template) => (
              <button
                key={template.id}
                type="button"
                className="template-chip"
                onClick={() => applyTemplate(template.id)}
              >
                {template.name}
              </button>
            ))}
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
              <span className="field-label">Name</span>
              <input value={name} onChange={(event) => setName(event.target.value)} placeholder="Morning standup" />
            </label>
            <label className="field field-wide">
              <span className="field-label">Prompt</span>
              <textarea rows={4} value={prompt} onChange={(event) => setPrompt(event.target.value)} />
            </label>
            <label className="field">
              <span className="field-label">Schedule (cron)</span>
              <input value={cron} onChange={(event) => setCron(event.target.value)} spellCheck={false} />
              <span className="field-hint">Five fields: minute hour day month weekday · in {timezone}</span>
            </label>
          </div>

          <div className="page-actions">
            <button className="primary-button" onClick={submit} disabled={!ready || busy} type="button">
              <Icon name="clock" size={15} />
              {busy ? 'Creating…' : 'Create automation'}
            </button>
            <button className="ghost-button" onClick={() => setOpen(false)} type="button">
              Cancel
            </button>
          </div>
        </div>
      ) : null}

      <div className="card-grid">
        {automations.map((automation) => (
          <article className="card" key={automation.id}>
            <div className="card-head">
              <div>
                <h3>{automation.name}</h3>
                <div className="card-meta">
                  <span className="kind kind-automation">automation</span>
                  {automation.triggers.map((trigger, index) => (
                    <span className="muted small" key={index}>
                      {triggerLabel(trigger)}
                    </span>
                  ))}
                </div>
              </div>
            </div>
            <p className="card-body">{automation.description ?? automation.prompt.slice(0, 160)}</p>
          </article>
        ))}
        {!automations.length ? (
          <div className="list-note">
            <p>No automations yet.</p>
            <p className="muted small">Start from a template above.</p>
          </div>
        ) : null}
      </div>
    </section>
  )
}
