'use client'

import { useMemo, useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useApp } from '@/lib/store'
import { creditsToDollars } from '@/lib/types'
import { money, relativeTime } from '@/lib/format'
import { Page } from '@/components/ui'
import { Icon, type IconName } from '@/components/Icon'
import { StatusPill } from '@/components/StatusPill'
import { CapyMascot, CapyCmark } from '@/components/Brand'
import { RowSkeleton } from '@/components/Skeleton'
import { ChatBar } from '@/components/Composer'

const STARTERS = [
  'A weekly release digest that reads every merged PR and writes one page.',
  'Invoice OCR: upload a PDF, extract line items, export CSV.',
  'A CLI that scaffolds a typed API client from an OpenAPI document.',
  'Fix the failing test suite and prove it with the command output.',
]

const HOUR = 3_600_000

interface Event {
  id: string
  kind: 'start' | 'tool' | 'commit' | 'fail' | 'issue'
  title: string
  sub: string
  at: number
}

const EVENT_ICON: Record<Event['kind'], IconName> = {
  start: 'play',
  tool: 'terminal',
  commit: 'git-pull',
  fail: 'x',
  issue: 'clipboard',
}

export default function HomePage() {
  const router = useRouter()
  const threads = useApp((state) => state.threads)
  const loading = useApp((state) => state.threadsLoading)
  const quickStart = useApp((state) => state.quickStart)
  const balance = useApp((state) => state.balance)
  const projects = useApp((state) => state.projects)
  const issues = useApp((state) => state.issues)
  const [busy, setBusy] = useState(false)

  const active = threads.filter((thread) => !thread.archived)
  const running = active.filter((thread) => thread.status === 'working')
  const needsYou = active.filter(
    (thread) => thread.needsYou || thread.hasUnreads || thread.status === 'failed' || thread.status === 'waiting',
  )
  const recent = useMemo(
    () =>
      [...active]
        .sort(
          (a, b) =>
            new Date(b.lastActivityAt ?? b.updatedAt).getTime() - new Date(a.lastActivityAt ?? a.updatedAt).getTime(),
        )
        .slice(0, 8),
    [active],
  )

  const spent = active.reduce((sum, thread) => sum + creditsToDollars(thread.usage?.totalCredits ?? 0), 0)

  const projectName = (id: string | null) => projects.find((project) => project.id === id)?.name ?? null

  const events = useMemo<Event[]>(() => {
    const list: Event[] = []
    for (const thread of active) {
      const title = thread.title ?? 'Untitled build'
      list.push({
        id: `${thread.id}-start`,
        kind: 'start',
        title: `Started “${title}”`,
        sub: [thread.lastModelId, projectName(thread.projectId)].filter(Boolean).join(' · ') || 'new build',
        at: new Date(thread.createdAt).getTime(),
      })
      const at = new Date(thread.lastActivityAt ?? thread.updatedAt).getTime()
      if (thread.status === 'failed') {
        list.push({ id: `${thread.id}-fail`, kind: 'fail', title: `Build failed — ${title}`, sub: 'open for the error', at })
      } else if (thread.status === 'working') {
        list.push({ id: `${thread.id}-run`, kind: 'tool', title: `Running in ${title}`, sub: 'tool calls streaming', at })
      } else {
        list.push({ id: `${thread.id}-done`, kind: 'commit', title: `Finished ${title}`, sub: money(creditsToDollars(thread.usage?.totalCredits ?? 0)), at })
      }
    }
    for (const issue of issues) {
      const at = new Date(issue.updatedAt ?? issue.createdAt ?? 0).getTime()
      if (!at) continue
      list.push({
        id: `issue-${issue.id}`,
        kind: 'issue',
        title: `${issue.code} ${issue.title}`,
        sub: issue.state?.name ?? 'issue',
        at,
      })
    }
    return list.sort((a, b) => b.at - a.at).slice(0, 9)
  }, [active, issues, projects])

  const now = Date.now()
  const windowStart = now - 6 * HOUR
  const pulse = useMemo(
    () =>
      active
        .map((thread) => {
          const start = new Date(thread.createdAt).getTime()
          const end = new Date(thread.lastActivityAt ?? thread.updatedAt).getTime()
          return { thread, start, end: Math.max(end, start + 60_000) }
        })
        .filter((row) => row.end > windowStart)
        .sort((a, b) => b.end - a.end)
        .slice(0, 7),
    [active, windowStart],
  )

  const start = async (body: string) => {
    const trimmed = body.trim()
    if (!trimmed || busy) return
    setBusy(true)
    const id = await quickStart(trimmed)
    setBusy(false)
    if (id) router.push(`/builds/${id}`)
  }

  const bars = pulse.length

  return (
    <div className="home-wrap">
      <Page>
        <section className="home-hero">
          <div className="home-hero-top">
            <h1>What should we build?</h1>
            <p className="page-sub">
              Describe the thing. Capy picks the model, the machine and the tools, then works in a thread you can
              watch.
            </p>
          </div>

          <div className="prompt-chips">
            <span className="faint tiny">Try</span>
            {STARTERS.map((starter) => (
              <button
                key={starter}
                type="button"
                className="prompt-chip"
                onClick={() => window.dispatchEvent(new CustomEvent('capy:insert-prompt', { detail: starter }))}
              >
                {starter}
              </button>
            ))}
          </div>
        </section>

        <div className="stats">
          <div className="stat">
            <span className="stat-label">Running now</span>
            <span className="stat-value">{running.length}</span>
            <span className="stat-foot">{running.length ? 'working on a machine' : 'nothing on the machines'}</span>
          </div>
          <div className="stat">
            <span className="stat-label">Needs you</span>
            <span className="stat-value" data-tone={needsYou.length ? 'warn' : undefined}>
              {needsYou.length}
            </span>
            <span className="stat-foot">failed or waiting builds</span>
          </div>
          <div className="stat">
            <span className="stat-label">Credit left</span>
            <span className="stat-value">
              {balance && !balance.unlimited && balance.remainingDollars !== null ? money(balance.remainingDollars) : '∞'}
            </span>
            <span className="stat-foot">
              {balance?.periodEnd ? `renews ${new Date(balance.periodEnd).toLocaleDateString()}` : 'no billing period'}
            </span>
          </div>
          <div className="stat">
            <span className="stat-label">Tracked spend</span>
            <span className="stat-value">{money(spent)}</span>
            <span className="stat-foot">{active.length} builds in this workspace</span>
          </div>
        </div>

        {running.length ? (
          <section style={{ marginBottom: 22 }}>
            <div className="sec-head">
              <h2 className="sec-label">Running now</h2>
              <Link className="btn btn-sm btn-ghost" href="/builds?filter=working">
                Open builds
                <Icon name="arrow" size={12} />
              </Link>
            </div>
            <div className="list">
              {running.map((thread) => (
                <Link key={thread.id} href={`/builds/${thread.id}`} className="list-row">
                  <span className="row-glyph" data-state="working">
                    <Icon name="bolt" size={13} />
                  </span>
                  <span className="list-main">
                    <span className="list-title">{thread.title ?? 'Untitled build'}</span>
                    <span className="list-sub">
                      <span>{thread.lastModelId ?? 'default model'}</span>
                      <span className="sep" />
                      <span>started {relativeTime(thread.createdAt)}</span>
                    </span>
                  </span>
                  <span className="list-meta">
                    <span className="money">{money(creditsToDollars(thread.usage?.totalCredits ?? 0))}</span>
                    <span className="when">{relativeTime(thread.lastActivityAt ?? thread.updatedAt)}</span>
                    <StatusPill status={thread.status} />
                  </span>
                </Link>
              ))}
            </div>
          </section>
        ) : null}

        <div className="home-grid">
          <section>
            <div className="sec-head">
              <h2 className="sec-label">Recent builds</h2>
              <Link className="btn btn-sm btn-ghost" href="/builds">
                All builds
                <Icon name="arrow" size={12} />
              </Link>
            </div>
            <div className="list">
              {loading && !recent.length ? <RowSkeleton rows={4} /> : null}
              {recent.map((thread) => (
                <Link key={thread.id} href={`/builds/${thread.id}`} className="list-row">
                  <span
                    className="row-glyph"
                    data-state={
                      thread.status === 'working'
                        ? 'working'
                        : thread.status === 'failed'
                          ? 'failed'
                          : thread.status === 'waiting'
                            ? 'waiting'
                            : 'idle'
                    }
                  >
                    <Icon name={thread.status === 'failed' ? 'x' : 'layers'} size={13} />
                  </span>
                  <span className="list-main">
                    <span className="list-title">{thread.title ?? 'Untitled build'}</span>
                    <span className="list-sub">
                      <span>{thread.status === 'failed' ? 'Failed — open for the error' : thread.lastModelId ?? 'idle'}</span>
                      <span className="sep" />
                      <span>{projectName(thread.projectId) ?? 'No project'}</span>
                    </span>
                  </span>
                  <span className="list-meta">
                    <span className="money">{money(creditsToDollars(thread.usage?.totalCredits ?? 0))}</span>
                    <span className="when">{relativeTime(thread.lastActivityAt ?? thread.updatedAt)}</span>
                    <StatusPill status={thread.status} />
                  </span>
                </Link>
              ))}
              {!loading && !recent.length ? (
                <div className="empty">
                  <span className="empty-mark">
                    <CapyMascot size={38} />
                  </span>
                  <h3>Nothing built yet</h3>
                  <p>Start above, or pick a recipe for a web app, bot, tool or game.</p>
                  <Link className="btn btn-primary" href="/new">
                    <Icon name="hammer" size={14} />
                    New build
                  </Link>
                </div>
              ) : null}
            </div>

          </section>

          <section>
            <div className="sec-head">
              <h2 className="sec-label">Needs you</h2>
              {needsYou.length ? <span className="chip chip-accent">{needsYou.length}</span> : null}
            </div>
            {needsYou.length ? (
              needsYou.slice(0, 3).map((thread) => (
                <div className="card-needs" key={thread.id}>
                  <div className="row" style={{ gap: 8 }}>
                    <CapyCmark size={16} flat />
                    <span className="needs-title">{thread.title ?? 'Untitled build'}</span>
                  </div>
                  <span className="needs-why">
                    {thread.status === 'failed'
                      ? 'The run stopped with an error — the transcript has the failing step.'
                      : thread.status === 'waiting'
                        ? 'Waiting on your answer before it continues.'
                        : 'New output you have not read yet.'}
                  </span>
                  <div className="needs-acts">
                    <Link className="btn btn-sm btn-primary" href={`/builds/${thread.id}`}>
                      Open build
                    </Link>
                    <Link className="btn btn-sm btn-ghost" href={`/builds/${thread.id}?stop=1`}>
                      Transcript
                    </Link>
                  </div>
                </div>
              ))
            ) : (
              <div className="panel-craft">
                <div className="inline-empty" style={{ padding: 18 }}>
                  Nothing is waiting on you.
                </div>
              </div>
            )}

            <div className="sec-head" style={{ marginTop: 18 }}>
              <h2 className="sec-label">Machine timeline</h2>
              <span className="tiny faint">last 6 hours</span>
            </div>
            <div className="panel-craft">
              <div className="pulse">
                {bars ? (
                  pulse.map(({ thread, start: from, end }) => {
                    const total = now - windowStart
                    const left = Math.max(0, ((from - windowStart) / total) * 100)
                    const width = Math.max(2.5, ((end - Math.max(from, windowStart)) / total) * 100)
                    return (
                      <div className="pulse-row" key={thread.id}>
                        <span className="pulse-name">{thread.title ?? 'Untitled build'}</span>
                        <span className="pulse-track">
                          <span
                            className="pulse-bar"
                            data-state={
                              thread.status === 'failed'
                                ? 'failed'
                                : thread.status === 'waiting'
                                  ? 'waiting'
                                  : thread.status === 'working'
                                    ? 'run'
                                    : 'idle'
                            }
                            data-live={thread.status === 'working'}
                            style={{ left: `${Math.min(left, 100)}%`, width: `${Math.min(width, 100 - left)}%` }}
                          />
                        </span>
                        <span className="pulse-time">{relativeTime(thread.lastActivityAt ?? thread.updatedAt)}</span>
                      </div>
                    )
                  })
                ) : (
                  <div className="inline-empty" style={{ padding: 18 }}>
                    No machine work in the last 6 hours.
                  </div>
                )}
                <div className="pulse-scale">
                  <span>6h ago</span>
                  <span>3h</span>
                  <span>now</span>
                </div>
              </div>
            </div>
            <div className="sec-head" style={{ marginTop: 20 }}>
              <h2 className="sec-label">Activity</h2>
              <span className="tiny faint">across the workspace</span>
            </div>
            <div className="panel-craft">
              <div className="feed">
                {events.length ? (
                  events.map((event) => (
                    <div className="feed-item" key={event.id}>
                      <span className="feed-icon" data-kind={event.kind}>
                        <Icon name={EVENT_ICON[event.kind]} size={11} />
                      </span>
                      <span className="feed-body">
                        <span className="feed-title">{event.title}</span>
                        <span className="feed-sub">{event.sub}</span>
                      </span>
                      <span className="feed-when">{relativeTime(new Date(event.at).toISOString())}</span>
                    </div>
                  ))
                ) : (
                  <div className="inline-empty" style={{ padding: 18 }}>
                    Started builds and updated issues show up here.
                  </div>
                )}
              </div>
            </div>
          </section>
        </div>
      </Page>
      <ChatBar onSubmit={start} busy={busy} showDelivery={false} placeholder="Start a new build — ⌘↵ to send" />
    </div>
  )
}
