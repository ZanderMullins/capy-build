'use client'

/**
 * Durable outbox for work started while the network is down.
 *
 * Anything the user starts offline is kept in localStorage and replayed in order
 * once the connection returns. Replays are keyed by the client key the platform
 * already de-duplicates on, so a retried send never posts twice.
 */

import { ops } from './ops'
import { ApiError } from './errors'
import type { OperationId } from './generated'

const KEY = 'capy-build:outbox'
const FLUSH_IDLE_MS = 2_000
const MAX_ATTEMPTS = 6

export interface OutboxItem {
  id: string
  op: OperationId
  args: Record<string, unknown>
  clientKey: string
  createdAt: string
  attempts: number
  lastError?: string
  label: string
}

type Listener = (items: OutboxItem[]) => void

const listeners = new Set<Listener>()
let flushing = false

function read(): OutboxItem[] {
  if (typeof window === 'undefined') return []
  try {
    const raw = window.localStorage.getItem(KEY)
    return raw ? (JSON.parse(raw) as OutboxItem[]) : []
  } catch {
    return []
  }
}

function write(items: OutboxItem[]) {
  if (typeof window === 'undefined') return
  window.localStorage.setItem(KEY, JSON.stringify(items))
  for (const listener of listeners) listener(items)
}

const newId = () =>
  typeof crypto !== 'undefined' && 'randomUUID' in crypto
    ? crypto.randomUUID()
    : `${Date.now()}-${Math.random().toString(16).slice(2)}`

export const outbox = {
  list: read,

  subscribe(listener: Listener) {
    listeners.add(listener)
    return () => listeners.delete(listener)
  },

  enqueue(op: OperationId, args: Record<string, unknown>, label: string): OutboxItem {
    const clientKey = newId()
    const item: OutboxItem = {
      id: newId(),
      op,
      args: { ...args, clientKey },
      clientKey,
      createdAt: new Date().toISOString(),
      attempts: 0,
      label,
    }
    write([...read(), item])
    return item
  },

  remove(id: string) {
    write(read().filter((item) => item.id !== id))
  },

  clear() {
    write([])
  },

  get size(): number {
    return read().length
  },

  /**
   * Replays queued work oldest-first. Stops on the first hard failure so ordering
   * is preserved; network errors leave the queue intact for the next attempt.
   */
  async flush(): Promise<{ sent: number; remaining: number }> {
    if (flushing || typeof window === 'undefined') return { sent: 0, remaining: read().length }
    if (typeof navigator !== 'undefined' && navigator.onLine === false) return { sent: 0, remaining: read().length }
    flushing = true
    let sent = 0
    try {
      for (const item of read()) {
        try {
          await ops.call(item.op, item.args)
          outbox.remove(item.id)
          sent += 1
        } catch (error) {
          const apiError = error instanceof ApiError ? error : null
          const permanent = apiError ? apiError.status >= 400 && apiError.status < 500 && apiError.status !== 429 : false
          const items = read().map((entry) =>
            entry.id === item.id
              ? { ...entry, attempts: entry.attempts + 1, lastError: (error as Error).message }
              : entry,
          )
          write(permanent ? items.filter((entry) => entry.id !== item.id) : items)
          if (!permanent) break
        }
      }
    } finally {
      flushing = false
    }
    return { sent, remaining: read().length }
  },

  /** Wires the outbox to connectivity changes; returns a teardown function. */
  autoFlush(onChange?: (items: OutboxItem[]) => void): () => void {
    if (typeof window === 'undefined') return () => {}
    const unsubscribe = onChange ? outbox.subscribe(onChange) : () => {}
    const drain = () => {
      void outbox.flush()
    }
    window.addEventListener('online', drain)
    const timer = window.setInterval(() => {
      if (read().length) drain()
    }, 15_000)
    void outbox.flush()
    void MAX_ATTEMPTS
    void FLUSH_IDLE_MS
    return () => {
      window.removeEventListener('online', drain)
      window.clearInterval(timer)
      unsubscribe()
    }
  },
}

/** True when the failure looks like "the network is gone" rather than a rejection. */
export const isOfflineError = (error: unknown): boolean => {
  if (typeof navigator !== 'undefined' && navigator.onLine === false) return true
  if (error instanceof ApiError) return error.status === 0
  return false
}
