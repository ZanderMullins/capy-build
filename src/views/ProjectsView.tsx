import { useMemo } from 'react'
import { creditsToDollars } from '../lib/feed'
import { money, relativeTime } from '../lib/format'
import { useStore } from '../lib/store'
import { Icon } from '../components/Icon'

export function ProjectsView() {
  const projects = useStore((state) => state.projects)
  const threads = useStore((state) => state.threads)
  const openThread = useStore((state) => state.openThread)
  const setView = useStore((state) => state.setView)
  const load = useStore((state) => state.loadProjects)

  const byProject = useMemo(() => {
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
          <p className="muted">Projects give a build its repositories and shared environment. Every thread lands in one.</p>
        </div>
        <button className="ghost-button" onClick={() => void load()} type="button">
          <Icon name="refresh" size={15} />
          Refresh
        </button>
      </header>

      {!projects.length ? (
        <div className="list-note">
          <p>This key can see no projects.</p>
          <p className="muted small">Threads without a project still run — they just get a fresh machine and no repo.</p>
        </div>
      ) : null}

      <div className="card-grid">
        {projects.map((project) => {
          const stats = byProject.get(project.id)
          const projectThreads = threads.filter((thread) => thread.projectId === project.id).slice(0, 4)
          return (
            <article className="card" key={project.id}>
              <div className="card-head">
                <div>
                  <h3>{project.name}</h3>
                  <div className="card-meta">
                    <span className="kind">{project.code}</span>
                    <span className="muted small">{project.visibility}</span>
                    {stats ? (
                      <span className="muted small">
                        {stats.count} builds · {money(stats.spend)}
                        {stats.live ? ` · ${stats.live} live` : ''}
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
                    <button
                      key={thread.id}
                      type="button"
                      className="project-thread"
                      onClick={() => void openThread(thread.id)}
                    >
                      <span>{thread.title ?? thread.id}</span>
                      <span className="muted small">{relativeTime(thread.updatedAt)}</span>
                    </button>
                  ))}
                </div>
              ) : null}

              <div className="card-actions">
                <button
                  className="ghost-button"
                  type="button"
                  onClick={() => {
                    window.dispatchEvent(new CustomEvent('capy:pick-project', { detail: project.id }))
                    setView('new')
                  }}
                >
                  <Icon name="hammer" size={14} />
                  Build here
                </button>
              </div>
            </article>
          )
        })}
      </div>
    </section>
  )
}
