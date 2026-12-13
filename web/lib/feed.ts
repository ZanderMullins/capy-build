import type { Message, StreamEvent, ThreadStatus } from './types'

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
  error: string | null
}

export const emptyFeed = (): ThreadFeed => ({
  items: [],
  live: [],
  status: 'idle',
  connection: 'connecting',
  running: false,
  loading: false,
  error: null,
})

export function applyEvent(feed: ThreadFeed, event: StreamEvent): ThreadFeed {
  switch (event.type) {
    case 'connection':
      return { ...feed, connection: event.state }
    case 'status':
      return { ...feed, status: event.status }
    case 'run':
      return event.phase === 'start' ? { ...feed, running: true } : { ...feed, running: false, live: [] }
    case 'turn':
      return event.phase === 'start' ? { ...feed, running: true } : { ...feed, running: false }
    case 'assistant': {
      const exists = feed.live.some((entry) => entry.callId === event.callId && entry.kind === 'assistant')
      const live = exists
        ? feed.live.map((entry) =>
            entry.callId === event.callId ? { ...entry, text: entry.text + event.text } : entry,
          )
        : [...feed.live, { callId: event.callId, kind: 'assistant' as const, text: event.text }]
      return { ...feed, live }
    }
    case 'tool_call': {
      if (feed.live.some((entry) => entry.callId === event.callId)) return feed
      return { ...feed, live: [...feed.live, { callId: event.callId, kind: 'tool', text: event.text, name: event.name }] }
    }
    case 'transcript': {
      const items = feed.items.some((item) => item.id === event.message.id)
        ? feed.items
        : [...feed.items, event.message]
      const live = feed.live.filter(
        (entry) => entry.callId !== event.message.callId && entry.callId !== event.message.id,
      )
      return { ...feed, items, live }
    }
    case 'done':
      return { ...feed, connection: 'closed', running: false, live: [] }
    case 'error':
      return { ...feed, error: event.message, connection: 'closed', running: false }
    default:
      return feed
  }
}
