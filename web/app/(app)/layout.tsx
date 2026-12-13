'use client'

import { useEffect, useState } from 'react'
import { useRouter, usePathname } from 'next/navigation'
import Link from 'next/link'
import { useApp } from '@/lib/store'
import { creditsToDollars } from '@/lib/types'
import { money, relativeTime } from '@/lib/format'
import { CapyFaceImg, CapyMark } from '@/components/Brand'
import { CapyScene } from '@/components/CapyScene'
import { EdgeDock, type Pod } from '@/components/EdgeDock'
import { Icon } from '@/components/Icon'
import { Palette } from '@/components/Palette'
import { Toasts } from '@/components/Toasts'

const THINGS: Array<{ href: string; label: string; icon: string }> = [
  { href: '/projects', label: 'Projects', icon: 'cube' },
  { href: '/issues', label: 'Issues', icon: 'clipboard' },
  { href: '/captains', label: 'Captains', icon: 'users' },
  { href: '/reviews', label: 'Reviews', icon: 'shield' },
  { href: '/automations', label: 'Automations', icon: 'clock' },
  { href: '/docks', label: 'Machines', icon: 'code' },
  { href: '/models', label: 'Models', icon: 'spark' },
  { href: '/addons', label: 'Add-ons', icon: 'grid' },
  { href: '/armor', label: 'Token armor', icon: 'gauge' },
  { href: '/appearance', label: 'Appearance', icon: 'palette' },
  { href: '/settings', label: 'Settings', icon: 'settings' },
]

export default function AppLayout({ children }: { children: React.ReactNode }) {
  const boot = useApp((state) => state.boot)
  const ready = useApp((state) => state.ready)
  const session = useApp((state) => state.session)
  const balance = useApp((state) => state.balance)
  const threads = useApp((state) => state.threads)
  const projects = useApp((state) => state.projects)
  const models = useApp((state) => state.models)
  const settings = useApp((state) => state.settings)
  const refreshThreads = useApp((state) => state.refreshThreads)
  const [paletteOpen, setPaletteOpen] = useState(false)
  const [moreOpen, setMoreOpen] = useState(false)
  const router = useRouter()
  const pathname = usePathname()

  useEffect(() => {
    void boot()
  }, [boot])

  useEffect(() => {
    if (ready && !session.authenticated) router.replace('/login')
  }, [ready, session.authenticated, router])

  useEffect(() => {
    if (!session.authenticated) return undefined
    const timer = setInterval(() => void refreshThreads(true), 30_000)
    return () => clearInterval(timer)
  }, [session.authenticated, refreshThreads])

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault()
        setPaletteOpen(true)
      }
      if (event.key === 'Escape') {
        setPaletteOpen(false)
        setMoreOpen(false)
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])

  if (!ready || !session.authenticated) {
    return (
      <>
        <CapyScene />
        <div className="splash">
          <CapyFaceImg size={76} />
          <p className="muted">Waking the capybara…</p>
        </div>
      </>
    )
  }

  const live = threads.filter((thread) => thread.status === 'working')
  const needsYou = threads.filter(
    (thread) => !thread.archived && (thread.hasUnreads || thread.status === 'failed' || thread.status === 'waiting'),
  )
  const recent = threads.filter((thread) => !thread.archived).slice(0, 6)
  const reviewing = threads.filter((thread) => thread.status === 'waiting' || thread.hasUnreads)
  const remaining = balance && !balance.unlimited && balance.remainingDollars !== null ? balance.remainingDollars : null

  const leftPods: Pod[] = [
    {
      key: 'builds',
      icon: 'layers',
      label: 'Builds',
      href: '/builds',
      active: pathname.startsWith('/builds'),
      render: () => (
        <div className="pod-list">
          {live.length ? (
            <div className="pod-live">
              <span className="pill-dot pulse" /> {live.length} working now
            </div>
          ) : null}
          {recent.length ? (
            recent.map((thread) => (
              <Link key={thread.id} href={`/builds/${thread.id}`} className="pod-row">
                <span className={`pod-state pod-state-${thread.status}`} />
                <span className="pod-row-title">{thread.title ?? 'Untitled build'}</span>
                <span className="pod-row-meta">{relativeTime(thread.lastActivityAt ?? thread.updatedAt)}</span>
              </Link>
            ))
          ) : (
            <p className="muted small">No builds yet. Ask for one from the bar.</p>
          )}
        </div>
      ),
    },
    {
      key: 'projects',
      icon: 'cube',
      label: 'Projects',
      href: '/projects',
      active: pathname.startsWith('/projects'),
      render: () => (
        <div className="pod-list">
          {projects.length ? (
            projects.slice(0, 6).map((project) => (
              <Link key={project.id} href="/projects" className="pod-row">
                <Icon name="folder" size={13} />
                <span className="pod-row-title">{project.name}</span>
                <span className="pod-row-meta">{project.code}</span>
              </Link>
            ))
          ) : (
            <p className="muted small">No projects wired up yet.</p>
          )}
        </div>
      ),
    },
    {
      key: 'issues',
      icon: 'clipboard',
      label: 'Issues',
      href: '/issues',
      active: pathname.startsWith('/issues'),
      render: () => (
        <div className="pod-list">
          <p className="muted small">
            {needsYou.length ? `${needsYou.length} builds want a look from you.` : 'Nothing needs you right now.'}
          </p>
          <Link className="pod-row" href="/issues">
            <Icon name="clipboard" size={13} />
            <span className="pod-row-title">Open the issue board</span>
          </Link>
        </div>
      ),
    },
    {
      key: 'machines',
      icon: 'code',
      label: 'Machines',
      href: '/docks',
      active: pathname.startsWith('/docks'),
      render: () => (
        <div className="pod-list">
          <p className="muted small">Cloud machines, docks and this device — the capybaras run wherever you point them.</p>
          <Link className="pod-row" href="/docks">
            <Icon name="code" size={13} />
            <span className="pod-row-title">See machines</span>
          </Link>
        </div>
      ),
    },
  ]

  const rightPods: Pod[] = [
    {
      key: 'credit',
      icon: 'coin',
      label: remaining !== null ? money(remaining, 0) : 'Credit',
      href: '/armor',
      render: () => (
        <div className="pod-credit">
          <div className="pod-credit-value">{remaining !== null ? money(remaining) : 'Unlimited'}</div>
          <p className="muted small">
            {live.length} running · {recent.length} builds this session
          </p>
          <Link className="pod-row" href="/armor">
            <Icon name="gauge" size={13} />
            <span className="pod-row-title">Token armor & spending</span>
          </Link>
        </div>
      ),
    },
    {
      key: 'automations',
      icon: 'clock',
      label: 'Automations',
      href: '/automations',
      active: pathname.startsWith('/automations'),
      render: () => (
        <div className="pod-list">
          <p className="muted small">
            Schedules, triggers and recurring builds live here.
          </p>
          <Link className="pod-row" href="/automations">
            <Icon name="clock" size={13} />
            <span className="pod-row-title">Schedules & triggers</span>
          </Link>
        </div>
      ),
    },
    {
      key: 'reviews',
      icon: 'shield',
      label: 'Reviews',
      href: '/reviews',
      active: pathname.startsWith('/reviews'),
      render: () => (
        <div className="pod-list">
          <p className="muted small">{reviewing.length ? `${reviewing.length} builds waiting on a review.` : 'No reviews pending.'}</p>
          <Link className="pod-row" href="/reviews">
            <Icon name="shield" size={13} />
            <span className="pod-row-title">Review queue</span>
          </Link>
        </div>
      ),
    },
    {
      key: 'models',
      icon: 'spark',
      label: 'Models',
      href: '/models',
      active: pathname.startsWith('/models'),
      render: () => (
        <div className="pod-list">
          <div className="pod-row pod-row-static">
            <span className="pod-auto">Auto</span>
            <span className="pod-row-title">Capy picks per task</span>
          </div>
          {models.slice(0, 4).map((model) => (
            <div key={model.id} className="pod-row pod-row-static">
              <Icon name="spark" size={13} />
              <span className="pod-row-title">{model.name}</span>
              {model.id === settings.defaultModelId ? <span className="pod-row-meta">default</span> : null}
            </div>
          ))}
          <Link className="pod-row" href="/models">
            <Icon name="arrow" size={13} />
            <span className="pod-row-title">All models</span>
          </Link>
        </div>
      ),
    },
    {
      key: 'more',
      icon: 'dots',
      label: 'Everything else',
      render: () => (
        <div className="pod-grid">
          {THINGS.map((thing) => (
            <Link key={thing.href} className="pod-tile" href={thing.href}>
              <Icon name={thing.icon} size={16} />
              {thing.label}
            </Link>
          ))}
        </div>
      ),
    },
  ]

  return (
    <>
      <CapyScene />

      <div className="world">
        <Link className="world-brand" href="/home">
          <CapyMark size={26} />
          <span>Capy Build</span>
        </Link>

        <EdgeDock side="left" pods={leftPods} title="Capy navigation" />
        <EdgeDock side="right" pods={rightPods} title="Capy widgets" />

        <main className="stage">
          <div className="stage-inner" key={pathname}>
            {children}
          </div>
        </main>

        <div className="world-foot">
          <button className="world-hint" type="button" onClick={() => setPaletteOpen(true)}>
            <Icon name="search" size={13} /> <kbd>⌘K</kbd> anything
          </button>
          {needsYou.length ? (
            <Link className="world-need" href="/builds">
              <span className="pill-dot pulse" /> {needsYou.length} need you
            </Link>
          ) : null}
        </div>
      </div>

      <Palette open={paletteOpen} onClose={() => setPaletteOpen(false)} />
      <Toasts />
    </>
  )
}
