'use client'

import { useEffect, useMemo, useState } from 'react'
import { useApp } from '@/lib/store'
import { CapyFaceImg } from './Brand'

const QUIPS = [
  'Ready when you are.',
  'Point me at something broken.',
  'I work for snacks and machine minutes.',
  'One calm capybara, zero panic.',
  'Small steps. Green builds.',
  'I read the diff so you do not have to.',
]

/** The little capybara that lives in the composer and reacts to what you do. */
export function MascotCompanion() {
  const sending = useApp((state) => state.sending)
  const running = useApp((state) => {
    const id = state.activeThreadId
    return id ? Boolean(state.feeds[id]?.running) : false
  })
  const [quip, setQuip] = useState(0)

  useEffect(() => {
    const timer = setInterval(() => setQuip((current) => (current + 1) % QUIPS.length), 9000)
    return () => clearInterval(timer)
  }, [])

  const mood = useMemo(() => {
    if (sending) return 'Sending…'
    if (running) return 'Working on it…'
    return QUIPS[quip]
  }, [sending, running, quip])

  return (
    <div className={`companion${running ? ' companion-busy' : ''}`} title={mood}>
      <span className="companion-face">
        <CapyFaceImg face={running || sending ? 'glasses' : 'captain'} size={34} />
      </span>
      <span className="companion-quip">{mood}</span>
    </div>
  )
}
