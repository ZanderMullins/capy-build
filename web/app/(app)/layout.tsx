'use client'

import { useEffect, useState } from 'react'
import { useRouter, usePathname } from 'next/navigation'
import Link from 'next/link'
import { useApp, type View } from '@/lib/store'
import { money } from '@/lib/format'
import { Icon } from '@/components/Icon'
import { Palette } from '@/components/Palette'
import { Toasts } from '@/components/Toasts'
import { ThreadList } from '@/components/ThreadList'

const NAV: Array<{ view: View; label: string; icon: string; href: string }> = [
  { view: 'builds', label: 'Builds', icon: 'layers', href: '/builds' },
  { view: 'new', label: 'New build', icon: 'plus', href: '/new' },
  { view: 'projects', label: 'Projects', icon: 'cube', href: '/projects' },
  { view: 'automations', label: 'Automations', icon: 'clock', href: '/automations' },
  { view: 'addons', label: 'Add-ons', icon: 'grid', href: '/addons' },
  { view: 'armor', label: 'Token armor', icon: 'gauge', href: '/armor' },
  { view: 'appearance', label: 'Appearance', icon: 'palette', href: '/appearance' },
  { view: 'settings', label: 'Settings', icon: 'settings', href: '/settings' },
]

export default function AppLayout({ children }: { children: React.ReactNode }) {
  const boot = useApp((state) => state.boot)
  const ready = useApp((state) => state.ready)
  const session = useApp((state) => state.session)
  const balance = useApp((state) => state.balance)
  const refreshThreads = useApp((state) => state.refreshThreads)
  const [paletteOpen, setPaletteOpen] = useState(false)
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
      if (event.key === 'Escape') setPaletteOpen(false)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])

  if (!ready || !session.authenticated) {
    return (
      <>
        <div className="aurora" aria-hidden="true">
          <span />
          <span />
          <span />
        </div>
        <div className="splash">
          <span className="brand-mark">⌘</span>
          <p className="muted">Starting Capy Build…</p>
        </div>
      </>
    )
  }

  const showThreads = pathname.startsWith('/builds')

  return (
    <>
      <div className="aurora" aria-hidden="true">
        <span />
        <span />
        <span />
      </div>
      <div className="app">
        <nav className="rail">
          <Link className="rail-logo" href="/builds" title="Capy Build">
            ⌘
          </Link>
          {NAV.map((item) => (
            <Link
              key={item.view}
              className={`rail-item${pathname.startsWith(item.href) ? ' rail-on' : ''}`}
              href={item.href}
              title={item.label}
            >
              <Icon name={item.icon} size={19} />
            </Link>
          ))}
          <div className="rail-spacer" />
          {balance && !balance.unlimited && balance.remainingDollars !== null ? (
            <Link className="rail-balance" href="/armor" title="Remaining credit">
              {money(balance.remainingDollars, 0)}
            </Link>
          ) : null}
        </nav>

        {showThreads ? <ThreadList /> : null}

        <main className="main">{children}</main>
      </div>

      <Palette open={paletteOpen} onClose={() => setPaletteOpen(false)} />
      <Toasts />
    </>
  )
}
