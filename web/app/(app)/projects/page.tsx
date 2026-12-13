'use client'

import { useMemo, useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { creditsToDollars } from '@/lib/types'
import { money, relativeTime } from '@/lib/format'
import { useApp } from '@/lib/store'
import { Icon } from '@/components/Icon'

export default function ProjectsPage() {
  const projects = useApp((state) => state.projects)
  const threads = useApp((state) => state.threads)
  const load = useApp((state) => state.loadProjects)
  const envVars = useApp((state) => state.envVars)
  const loadEnvVars = useApp((state) => state.loadEnvVars)
  const saveEnvVars = useApp((state) => state.saveEnvVars)
  const [envName, setEnvName] = useState('')
  const [envValue, setEnvValue] = useState('')
  const [expanded, setExpanded] = useState<string | null>(null)
  const router = useRouter()

  const stats = useMemo(() => {
    const map = new Map<string, { count: number; spend: number; live: number }>()
    for (const thread of threads) {
      if (!thread.projectId) continue
      const entry = map.get(thread.projectId) ?? { count: 0, spend: 0, live: 0 }
      entry.count += 1
      entry.spend += creditsToDollars(thread.usage?.totalCredits ?? 0)
      if (thread.status === 'working') entry.live += 1
      map.set(thread.projectId, entry)
    }
    return map
  }, [threads])

  return (
    <section className="page">
      <header className="page-head">
        <div>
          <h1>Projects</h1>
          <p className="muted">Projects give a build its repositories and shared environment.</p>
        </div>
        <button className="ghost-button" onClick={() => void load()} type="button">
          <Icon name="refresh" size={15} />
          Refresh
        </button>
      </header>

      {!projects.length ? (
        <div className="list-note">
          <p>This key can see no projects.</p>
          <p className="muted small">Threads without a project still run — on a fresh machine with no repo.</p>
        </div>
      ) : null}

      <div className="card-grid">
        {projects.map((project) => {
          const entry = stats.get(project.id)
          const projectThreads = threads.filter((thread) => thread.projectId === project.id).slice(0, 4)
          return (
            <article className="card" key={project.id}>
              <div className="card-head">
                <div>
                  <h3>{project.name}</h3>
                  <div className="card-meta">
                    <span className="kind">{project.code}</span>
                    <span className="muted small">{project.visibility}</span>
                    {entry ? (
                      <span className="muted small">
                        {entry.count} builds · {money(entry.spend)}
                        {entry.live ? ` · ${entry.live} live` : ''}
                      </span>
                    ) : (
                      <span className="muted small">no builds yet</span>
                    )}
                  </div>
                </div>
              </div>
              {project.description ? <p className="card-body">{project.description}</p> : null}
              <div className="tags">
                {project.repos.slice(0, 4).map((repo, index) => (
                  <span className="tag" key={index}>
                    {repo.fullName ?? repo.name ?? 'repo'}
                  </span>
                ))}
                {!project.repos.length ? <span className="tag">no repos</span> : null}
              </div>

              {projectThreads.length ? (
                <div className="project-threads">
                  {projectThreads.map((thread) => (
                    <Link key={thread.id} className="project-thread" href={`/builds/${thread.id}`}>
                      <span>{thread.title ?? thread.id}</span>
                      <span className="muted small">{relativeTime(thread.updatedAt)}</span>
                    </Link>
                  ))}
                </div>
              ) : null}

              {expanded === project.id ? (
                <div className="card-detail">
                  <div className="detail-line">
                    <span className="field-label">Env</span>
                    <span className="mono-list">
                      {envVars[project.id]?.length
                        ? `${envVars[project.id].length} shared variables`
                        : 'loading…'}
                    </span>
                  </div>
                  {(envVars[project.id] ?? []).map((variable) => (
                    <div className="env-row" key={variable.name}>
                      <span>{variable.name}</span>
                      <span className="env-set">set</span>
                    </div>
                  ))}
                  <div className="env-editor">
                    <input
                      value={envName}
                      placeholder="NAME"
                      spellCheck={false}
                      onChange={(event) => setEnvName(event.target.value.toUpperCase().replace(/[^A-Z0-9_]/g, '_'))}
                    />
                    <input
                      value={envValue}
                      placeholder="value (write only)"
                      type="password"
                      onChange={(event) => setEnvValue(event.target.value)}
                    />
                    <button
                      className="ghost-button"
                      type="button"
                      disabled={!envName || !envValue}
                      onClick={async () => {
                        await saveEnvVars(project.id, [{ name: envName, value: envValue }])
                        setEnvName('')
                        setEnvValue('')
                      }}
                    >
                      Save
                    </button>
                  </div>
                </div>
              ) : null}

              <div className="card-actions">
                <button
                  className="ghost-button"
                  type="button"
                  onClick={() => {
                    window.dispatchEvent(new CustomEvent('capy:pick-project', { detail: project.id }))
                    router.push('/new')
                  }}
                >
                  <Icon name="hammer" size={14} />
                  Build here
                </button>
                <button
                  className="ghost-button"
                  type="button"
                  onClick={() => {
                    const next = expanded === project.id ? null : project.id
                    setExpanded(next)
                    if (next) void loadEnvVars(project.id)
                  }}
                >
                  <Icon name="key" size={14} />
                  Env
                </button>
              </div>
            </article>
          )
        })}
      </div>
    </section>
  )
}
