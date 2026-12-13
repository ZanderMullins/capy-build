'use client'

import { useEffect } from 'react'

export function ServiceWorker() {
  useEffect(() => {
    if (typeof navigator === 'undefined' || !('serviceWorker' in navigator)) return
    if (process.env.NODE_ENV !== 'production') return
    const timer = setTimeout(() => {
      navigator.serviceWorker.register('/sw.js').catch(() => undefined)
    }, 1500)
    return () => clearTimeout(timer)
  }, [])
  return null
}
