'use client'

import { useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { useApp } from '@/lib/store'
import { Shell } from '@/components/Shell'
import { CapyMark } from '@/components/Brand'

export default function AppLayout({ children }: { children: React.ReactNode }) {
  const boot = useApp((state) => state.boot)
  const ready = useApp((state) => state.ready)
  const session = useApp((state) => state.session)
  const refreshThreads = useApp((state) => state.refreshThreads)
  const router = useRouter()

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

  if (!ready || !session.authenticated) {
    return (
      <div className="splash">
        <CapyMark size={28} />
        <span>Loading workspace…</span>
      </div>
    )
  }

  return <Shell>{children}</Shell>
}
