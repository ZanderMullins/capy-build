import type { Message, StreamEvent, ThreadStatus } from '@shared/types'

export interface LiveEntry {
  callId: string
  kind: 'assistant' | 'tool'
  text: string
  name?: string
}

export interface ThreadFeed {
  items: Message[]
  live: LiveEntry[]
  status: ThreadStatus
  connection: 'connecting' | 'open' | 'retrying' | 'closed'
  running: boolean
  loading: boolean
  hasOlder: boolean
  error: string | null
}

export const emptyFeed = (): ThreadFeed => ({
  items: [],
  live: [],
  status: 'idle',
  connection: 'connecting',
  running: false,
  loading: false,
  hasOlder: false,
  error: null,
})

/**
 * Merges one stream frame into a thread feed. Pure so the rules from the
 * streaming docs stay in one place:
 *  - `assistant` fragments accumulate under their callId until the matching
 *    `transcript` entry arrives and replaces them.
 *  - `tool_call` frames share their callId with the `transcript` id that
 *    replaces them.
 *  - unresolved live fragments are dropped when the run ends.
 */
export function applyEvent(feed: ThreadFeed, event: StreamEvent): ThreadFeed {
  switch (event.type) {
    case 'connection':
      return { ...feed, connection: event.state }
    case 'status':
      return { ...feed, status: event.status }
    case 'run':
      return event.phase === 'start'
        ? { ...feed, running: true }
        : { ...feed, running: false, live: [] }
    case 'turn':
      return event.phase === 'start' ? { ...feed, running: true } : { ...feed, running: false }
    case 'assistant': {
      const existing = feed.live.find((entry) => entry.callId === event.callId && entry.kind === 'assistant')
      const live = existing
        ? feed.live.map((entry) =>
            entry.callId === event.callId ? { ...entry, text: entry.text + event.text } : entry,
          )
        : [...feed.live, { callId: event.callId, kind: 'assistant' as const, text: event.text }]
      return { ...feed, live }
    }
    case 'tool_call': {
      const exists = feed.live.some((entry) => entry.callId === event.callId)
      if (exists) return feed
      return { ...feed, live: [...feed.live, { callId: event.callId, kind: 'tool', text: event.text, name: event.name }] }
    }
    case 'transcript': {
      const message = event.message
      const already = feed.items.some((item) => item.id === message.id)
      const items = already ? feed.items : [...feed.items, message]
      const live = feed.live.filter((entry) => entry.callId !== message.callId && entry.callId !== message.id)
      return { ...feed, items, live }
    }
    case 'done':
      return { ...feed, connection: 'closed', running: false, live: [] }
    case 'error':
      return { ...feed, error: event.message, connection: 'closed', running: false }
    case 'heartbeat':
    default:
      return feed
  }
}

export function mergeTranscript(feed: ThreadFeed, items: Message[], hasOlder: boolean): ThreadFeed {
  const known = new Set(feed.items.map((item) => item.id))
  const merged = [...items.filter((item) => !known.has(item.id)), ...feed.items]
  return { ...feed, items: merged, hasOlder, loading: false }
}

/** Thread cost is reported in credits; Capy credits are billed at $1 per 1,000. */
export const CREDITS_PER_DOLLAR = 1000
export const creditsToDollars = (credits: number): number => credits / CREDITS_PER_DOLLAR
