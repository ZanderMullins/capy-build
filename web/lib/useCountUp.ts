'use client'

import { useEffect, useRef, useState } from 'react'

/** Eases a number toward its target so figures feel alive instead of snapping. */
export function useCountUp(value: number, duration = 650): number {
  const [display, setDisplay] = useState(value)
  const from = useRef(value)
  const frame = useRef<number | null>(null)

  useEffect(() => {
    const start = performance.now()
    const origin = from.current
    const delta = value - origin
    if (Math.abs(delta) < 0.0001) {
      setDisplay(value)
      return undefined
    }

    const tick = (now: number) => {
      const progress = Math.min(1, (now - start) / duration)
      const eased = 1 - Math.pow(1 - progress, 3)
      setDisplay(origin + delta * eased)
      if (progress < 1) frame.current = requestAnimationFrame(tick)
      else from.current = value
    }

    frame.current = requestAnimationFrame(tick)
    return () => {
      if (frame.current) cancelAnimationFrame(frame.current)
      from.current = value
    }
  }, [value, duration])

  return display
}
