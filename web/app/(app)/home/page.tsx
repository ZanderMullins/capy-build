'use client'

import Link from 'next/link'
import { useApp } from '@/lib/store'
import { creditsToDollars } from '@/lib/types'
import { money, relativeTime } from '@/lib/format'
import { CommandBar, CommandChips } from '@/components/CommandBar'
import { CapyFaceImg } from '@/components/Brand'
import { Icon } from '@/components/Icon'
import { StatusPill } from '@/components/StatusPill'

export default function HomePage() {
  const threads = useApp((state) => state.threads)
  const loading = useApp((state) => state.threadsLoading)
  const balance = useApp((state) => state.balance)

  const running = threads.filter((thread) => thread.status === 'working')
  const needsYou = threads.filter(
    (thread) => !thread.archived && (thread.hasUnreads || thread.status === 'failed' || thread.status === 'waiting'),
  )
  const recent = threads.filter((thread) => !thread.archived && thread.status !== 'working').slice(0, 6)

  return (
    <section className="home-world">
      <div className="hero">
        <div className="hero-capy">
          <CapyFaceImg face="captain" size={72} className="hero-capy-img" />
          <span className="hero-capy-shadow" />
        </div>
        <h1>What should the capybaras build?</h1>
        <p className="hero-sub">
          One bar. Capy picks the model, the tools and the machines — you just say the thing.
        </p>

        <CommandBar autoFocus />
        <CommandChips />
      </div>

      {running.length ? (
        <div className="herd-strip">
          {running.map((thread) => (
            <Link key={thread.id} href={`/builds/${thread.id}`} className="herd-card">
              <span className="herd-card-face">
                <CapyFaceImg face="glasses" size={22} />
              </span>
              <span className="herd-card-body">
                <strong>{thread.title ?? 'Untitled build'}</strong>
                <span className="muted small">
                  {money(creditsToDollars(thread.usage?.totalCredits ?? 0))} ·{' '}
                  {relativeTime(thread.lastActivityAt ?? thread.updatedAt)}
                </span>
              </span>
              <span className="pill-dot pulse" />
            </Link>
          ))}
        </div>
      ) : null}

      <div className="home-recent">
        <div className="home-recent-head">
          <span>Recent</span>
          <Link href="/builds" className="home-recent-all">
            all builds <Icon name="arrow" size={12} />
          </Link>
        </div>
        <div className="home-recent-list">
          {loading && !recent.length
            ? [0, 1, 2].map((row) => (
                <div className="home-recent-row" key={row}>
                  <span className="skeleton-bar" style={{ width: '46%' }} />
                </div>
              ))
            : recent.map((thread) => (
                <Link key={thread.id} href={`/builds/${thread.id}`} className="home-recent-row">
                  <StatusPill status={thread.status} small />
                  <span className="home-recent-title">{thread.title ?? 'Untitled build'}</span>
                  <span className="mono-cost muted small">{money(creditsToDollars(thread.usage?.totalCredits ?? 0))}</span>
                  <span className="muted small">{relativeTime(thread.lastActivityAt ?? thread.updatedAt)}</span>
                </Link>
              ))}
          {!recent.length && !loading ? (
            <div className="home-recent-empty">
              <CapyFaceImg face="detective" size={34} />
              <span className="muted small">Quiet herd. Type above and I&apos;ll get to work.</span>
            </div>
          ) : null}
        </div>
      </div>

      {needsYou.length ? (
        <Link className="home-need" href="/builds">
          <span className="pill-dot pulse" />
          {needsYou.length} build{needsYou.length === 1 ? '' : 's'} waiting on you
          <Icon name="chevron" size={12} />
        </Link>
      ) : null}
    </section>
  )
}
