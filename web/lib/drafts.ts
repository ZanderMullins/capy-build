'use client'

/**
 * Per-conversation drafts. Kept outside React state: writing a draft on every
 * keystroke must not re-render the shell, so the composer holds its own text and
 * syncs here, and a tab that is reopened reads its draft back synchronously.
 */

const KEY = 'capy-build:drafts'
const LIMIT = 40

type Drafts = Record<string, string>

let cache: Drafts | null = null
let flush: ReturnType<typeof setTimeout> | null = null

function load(): Drafts {
  if (cache) return cache
  if (typeof window === 'undefined') {
    cache = {}
    return cache
  }
  try {
    cache = JSON.parse(window.sessionStorage.getItem(KEY) ?? '{}') as Drafts
  } catch {
    cache = {}
  }
  return cache
}

function persist() {
  if (typeof window === 'undefined' || !cache) return
  if (flush) clearTimeout(flush)
  flush = setTimeout(() => {
    try {
      const entries = Object.entries(cache ?? {}).slice(-LIMIT)
      window.sessionStorage.setItem(KEY, JSON.stringify(Object.fromEntries(entries)))
    } catch {
      /* session storage may be unavailable */
    }
  }, 250)
}

export const drafts = {
  get(threadId: string | null): string {
    if (!threadId) return ''
    return load()[threadId] ?? ''
  },
  set(threadId: string | null, text: string): void {
    if (!threadId) return
    const store = load()
    if (store[threadId] === text) return
    if (text) store[threadId] = text
    else delete store[threadId]
    persist()
  },
  clear(threadId: string | null): void {
    this.set(threadId, '')
  },
}
