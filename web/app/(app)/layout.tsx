'use client'

import { useEffect, useState } from 'react'
import { useRouter, usePathname } from 'next/navigation'
import Link from 'next/link'
import { useApp, type View } from '@/lib/store'
import { money } from '@/lib/format'
import { CapyFaceImg, CapyMark } from '@/components/Brand'
import { Icon } from '@/components/Icon'
import { Palette } from '@/components/Palette'
import { Toasts } from '@/components/Toasts'
import { ThreadList } from '@/components/ThreadList'

const NAV: Array<{ view: View; label: string; icon: string; href: string }> = [
  { view: 'builds', label: 'Builds', icon: 'layers', href: '/builds' },
  { view: 'new', label: 'New build', icon: 'plus', href: '/new' },
  { view: 'projects', label: 'Projects', icon: 'cube', href: '/projects' },
  { view: 'issues', label: 'Issues', icon: 'clipboard', href: '/issues' },
  { view: 'captains', label: 'Captains', icon: 'users', href: '/captains' },
  { view: 'reviews', label: 'Reviews', icon: 'shield', href: '/reviews' },
  { view: 'automations', label: 'Automations', icon: 'clock', href: '/automations' },
  { view: 'addons', label: 'Add-ons', icon: 'grid', href: '/addons' },
  { view: 'armor', label: 'Token armor', icon: 'gauge', href: '/armor' },
  { view: 'appearance', label: 'Appearance', icon: 'palette', href: '/appearance' },
  { view: 'settings', label: 'Settings', icon: 'settings', href: '/settings' },
]

const TABS: Array<{ href: string; label: string; icon: string }> = [
  { href: '/builds', label: 'Builds', icon: 'layers' },
  { href: '/new', label: 'New', icon: 'plus' },
  { href: '/issues', label: 'Issues', icon: 'clipboard' },
  { href: '/armor', label: 'Armor', icon: 'gauge' },
]

export default function AppLayout({ children }: { children: React.ReactNode }) {
  const boot = useApp((state) => state.boot)
  const ready = useApp((state) => state.ready)
  const session = useApp((state) => state.session)
  const balance = useApp((state) => state.balance)
  const refreshThreads = useApp((state) => state.refreshThreads)
  const [paletteOpen, setPaletteOpen] = useState(false)
  const [drawerOpen, setDrawerOpen] = useState(false)
  const router = useRouter()
  const pathname = usePathname()

  useEffect(() => {
    void boot()
  }, [boot])

  useEffect(() => {
    if (ready && !session.authenticated) router.replace('/login')
  }, [ready, session.authenticated, router])

  useEffect(() => {
    setDrawerOpen(false)
  }, [pathname])

  useEffect(() => {
    if (!session.authenticated) return undefined
    const timer = setInterval(() => void refreshThreads(true), 30_000)
    return () => clearInterval(timer)
  }, [session.authenticated, refreshThreads])

  useEffect(() => {
    const openDrawer = () => setDrawerOpen(true)
    window.addEventListener('capy:open-drawer', openDrawer)
    return () => window.removeEventListener('capy:open-drawer', openDrawer)
  }, [])

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault()
        setPaletteOpen(true)
      }
      if (event.key === 'Escape') {
        setPaletteOpen(false)
        setDrawerOpen(false)
      }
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
          <CapyFaceImg size={76} />
          <p className="muted">Waking the capybara…</p>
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
        <header className="topbar">
          <button className="icon-button" type="button" onClick={() => setDrawerOpen((open) => !open)} aria-label="Menu">
            <Icon name="menu" size={18} />
          </button>
          <span className="topbar-logo">
            <CapyMark size={24} />
          </span>
          <span className="topbar-title">Capy Build</span>
          <div className="topbar-actions">
            <button className="icon-button" type="button" onClick={() => setPaletteOpen(true)} aria-label="Search">
              <Icon name="search" size={17} />
            </button>
            <Link className="icon-button" href="/new" aria-label="New build">
              <Icon name="plus" size={18} />
            </Link>
          </div>
        </header>

        <nav className="rail">
          <Link
            className="rail-logo"
            href="/builds"
            title="Capy Build"
            onClick={() => {
              const lines = [
                'Capybara online. Give me a repository and a grudge.',
                'I run on snacks and machine minutes.',
                'Every build starts with a nap. Then it ships.',
                'You bring the roadmap. I bring the calm.',
              ]
              useApp.getState().toast('info', lines[Math.floor(Math.random() * lines.length)])
            }}
          >
            <CapyMark size={30} />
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

        {showThreads ? <ThreadList open={drawerOpen} onNavigate={() => setDrawerOpen(false)} /> : null}
        {showThreads && drawerOpen ? <div className="drawer-veil" onClick={() => setDrawerOpen(false)} /> : null}

        <main className="main">
          <div className="route" key={pathname}>
            {children}
          </div>
        </main>
      </div>

      <nav className="tabbar">
        {TABS.map((tab) => (
          <Link key={tab.href} className={`tab${pathname.startsWith(tab.href) ? ' tab-on' : ''}`} href={tab.href}>
            <Icon name={tab.icon} size={19} />
            {tab.label}
          </Link>
        ))}
        <button className="tab" type="button" onClick={() => setDrawerOpen(true)}>
          <Icon name="menu" size={19} />
          More
        </button>
      </nav>

      <Palette open={paletteOpen} onClose={() => setPaletteOpen(false)} />
      <Toasts />
    </>
  )
}
