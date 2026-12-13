'use client'

import { useMemo, useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { creditsToDollars } from '@/lib/types'
import { money, relativeTime } from '@/lib/format'
import { useApp } from '@/lib/store'
import { Icon } from '@/components/Icon'
import { EmptyState, Page, PageHead } from '@/components/ui'

export default function ProjectsPage() {
  const router = useRouter()
  const projects = useApp((state) => state.projects)
  const threads = useApp((state) => state.threads)
  const load = useApp((state) => state.loadProjects)
  const envVars = useApp((state) => state.envVars)
  const loadEnvVars = useApp((state) => state.loadEnvVars)
  const saveEnvVars = useApp((state) => state.saveEnvVars)
  const [envName, setEnvName] = useState('')
  const [envValue, setEnvValue] = useState('')
  const [expanded, setExpanded] = useState<string | null>(null)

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
    <Page>
      <PageHead
        title="Projects"
        sub="Projects give a build its repositories and a shared environment."
        actions={
          <button className="btn" onClick={() => void load()} type="button">
            <Icon name="refresh" size={14} />
            Refresh
          </button>
        }
      />

      {!projects.length ? (
        <div className="list">
          <EmptyState
            title="This key sees no projects"
            body="Threads without a project still run — on a fresh machine with no repository. Create a project in Capy and it appears here."
            action={
              <Link className="btn btn-primary" href="/new">
                <Icon name="hammer" size={14} />
                Build without a project
              </Link>
            }
            icon="folder"
          />
        </div>
      ) : null}

      <div className="cards">
        {projects.map((project) => {
          const entry = stats.get(project.id)
          const projectThreads = threads.filter((thread) => thread.projectId === project.id).slice(0, 4)
          return (
            <article className="card" key={project.id}>
              <div className="card-head">
                <div className="stack" style={{ gap: 2, minWidth: 0 }}>
                  <h3>{project.name}</h3>
                  <div className="card-meta">
                    <span className="chip chip-mono">{project.code}</span>
                    <span>{project.visibility}</span>
                    <span>
                      {entry ? `${entry.count} builds · ${money(entry.spend)}` : 'no builds yet'}
                      {entry?.live ? ` · ${entry.live} live` : ''}
                    </span>
                  </div>
                </div>
              </div>
              {project.description ? <p className="card-body">{project.description}</p> : null}
              <div className="tags">
                {project.repos.slice(0, 4).map((repo, index) => (
                  <span className="tag" key={index}>
                    <Icon name="git-pull" size={10} />
                    {repo.fullName ?? repo.name ?? 'repo'}
                  </span>
                ))}
                {!project.repos.length ? <span className="tag">no repos</span> : null}
              </div>

              {projectThreads.length ? (
                <div className="stack" style={{ gap: 2 }}>
                  {projectThreads.map((thread) => (
                    <Link key={thread.id} className="rail-nav-item" href={`/builds/${thread.id}`}>
                      <Icon name="layers" size={13} />
                      <span className="truncate">{thread.title ?? thread.id}</span>
                      <span className="sb-count">{relativeTime(thread.updatedAt)}</span>
                    </Link>
                  ))}
                </div>
              ) : null}

              {expanded === project.id ? (
                <div className="stack" style={{ gap: 8 }}>
                  <span className="field-label">Environment</span>
                  {(envVars[project.id] ?? []).map((variable) => (
                    <div className="row-between" key={variable.name}>
                      <span className="mono">{variable.name}</span>
                      <span className="chip chip-good">set</span>
                    </div>
                  ))}
                  {!envVars[project.id]?.length ? <span className="faint tiny">No shared variables yet.</span> : null}
                  <div className="row" style={{ gap: 4 }}>
                    <input
                      className="input input-sm"
                      value={envName}
                      placeholder="NAME"
                      spellCheck={false}
                      onChange={(event) => setEnvName(event.target.value.toUpperCase().replace(/[^A-Z0-9_]/g, '_'))}
                    />
                    <input
                      className="input input-sm"
                      value={envValue}
                      placeholder="value"
                      type="password"
                      onChange={(event) => setEnvValue(event.target.value)}
                    />
                    <button
                      className="btn btn-sm"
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
                  <span className="faint tiny">Values are write-only: the API returns names only.</span>
                </div>
              ) : null}

              <div className="card-actions">
                <button
                  className="btn btn-sm"
                  type="button"
                  onClick={() => {
                    window.dispatchEvent(new CustomEvent('capy:pick-project', { detail: project.id }))
                    router.push('/new')
                  }}
                >
                  <Icon name="hammer" size={13} />
                  Build here
                </button>
                <button
                  className="btn btn-sm"
                  type="button"
                  onClick={() => {
                    const next = expanded === project.id ? null : project.id
                    setExpanded(next)
                    if (next) void loadEnvVars(project.id)
                  }}
                >
                  <Icon name="key" size={13} />
                  Env
                </button>
              </div>
            </article>
          )
        })}
      </div>
    </Page>
  )
}
