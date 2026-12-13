'use client'

import { useMemo, useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useApp } from '@/lib/store'
import { creditsToDollars } from '@/lib/types'
import { money, relativeTime } from '@/lib/format'
import { Page } from '@/components/ui'
import { Icon } from '@/components/Icon'
import { StatusPill } from '@/components/StatusPill'
import { CapyMascot } from '@/components/Brand'
import { RowSkeleton } from '@/components/Skeleton'
import { ChatBar } from '@/components/Composer'

const STARTERS = [
  'A weekly release digest that reads every merged PR and writes one page.',
  'Invoice OCR: upload a PDF, extract line items, export CSV.',
  'A CLI that scaffolds a typed API client from an OpenAPI document.',
  'Fix the failing test suite and prove it with the command output.',
]

export default function HomePage() {
  const router = useRouter()
  const threads = useApp((state) => state.threads)
  const loading = useApp((state) => state.threadsLoading)
  const quickStart = useApp((state) => state.quickStart)
  const balance = useApp((state) => state.balance)
  const [busy, setBusy] = useState(false)

  const active = threads.filter((thread) => !thread.archived)
  const running = active.filter((thread) => thread.status === 'working')
  const needsYou = active.filter((thread) => thread.hasUnreads || thread.status === 'failed' || thread.status === 'waiting')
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

  const start = async (body: string) => {
    const trimmed = body.trim()
    if (!trimmed || busy) return
    setBusy(true)
    const id = await quickStart(trimmed)
    setBusy(false)
    if (id) router.push(`/builds/${id}`)
  }

  return (
    <div className="home-wrap">
    <Page>
      <section className="home-hero">
        <div className="home-hero-top">
          <h1>What should we build?</h1>
          <p className="page-sub">
            Describe the thing. Capy picks the model, the machine and the tools, then works in a thread you can watch.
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
          <span className="stat-value">{needsYou.length}</span>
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
        <section style={{ marginBottom: 16 }}>
          <div className="row-between" style={{ marginBottom: 8 }}>
            <h2>Running now</h2>
            <Link className="btn btn-sm btn-ghost" href="/builds?filter=working">
              Open builds
              <Icon name="arrow" size={12} />
            </Link>
          </div>
          <div className="list">
            {running.map((thread) => (
              <Link key={thread.id} href={`/builds/${thread.id}`} className="list-row">
                <span className="build-avatar">
                  <Icon name="bolt" size={11} />
                </span>
                <span className="list-main">
                  <span className="list-title">{thread.title ?? 'Untitled build'}</span>
                  <span className="list-sub">{thread.lastModelId ?? 'default model'} · started {relativeTime(thread.createdAt)}</span>
                </span>
                <span className="list-meta">
                  <span className="mono">{money(creditsToDollars(thread.usage?.totalCredits ?? 0))}</span>
                  <StatusPill status={thread.status} />
                </span>
              </Link>
            ))}
          </div>
        </section>
      ) : null}

      <section>
        <div className="row-between" style={{ marginBottom: 8 }}>
          <h2>Recent builds</h2>
          <Link className="btn btn-sm btn-ghost" href="/builds">
            All builds
            <Icon name="arrow" size={12} />
          </Link>
        </div>
        <div className="list">
          {loading && !recent.length ? <RowSkeleton rows={4} /> : null}
          {recent.map((thread) => (
            <Link key={thread.id} href={`/builds/${thread.id}`} className="list-row">
              <span className="build-avatar">
                <Icon name={thread.status === 'failed' ? 'x' : 'layers'} size={11} />
              </span>
              <span className="list-main">
                <span className="list-title">{thread.title ?? 'Untitled build'}</span>
                <span className="list-sub">{thread.status === 'failed' ? 'Failed — open for the error' : thread.lastModelId ?? 'idle'}</span>
              </span>
              <span className="list-meta">
                <span className="mono">{money(creditsToDollars(thread.usage?.totalCredits ?? 0))}</span>
                <span className="tiny faint" style={{ width: 62, textAlign: 'right' }}>
                  {relativeTime(thread.lastActivityAt ?? thread.updatedAt)}
                </span>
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
    </Page>
      <ChatBar onSubmit={start} busy={busy} showDelivery={false} placeholder="Start a new build — ⌘↵ to send" />
    </div>
  )
}
