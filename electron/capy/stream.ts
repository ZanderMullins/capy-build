import type { Message, StreamEvent, ThreadStatus } from '../../shared/types'
import { CapyApiError, type CapyClient } from './client'

interface Frame {
  event: string
  data: string
  id?: string
}

interface ThreadStreamOptions {
  client: CapyClient
  threadId: string
  emit: (event: StreamEvent) => void
}

const MAX_BACKOFF_MS = 15_000

/**
 * Holds one SSE connection open per thread and reconnects with the last event
 * id, per https://docs.capy.ai/api-reference/streaming.
 */
export class ThreadStream {
  private readonly controller = new AbortController()
  private lastEventId: string | null = null
  private retryMs = 2000
  private closed = false

  constructor(private readonly options: ThreadStreamOptions) {}

  start(): void {
    void this.loop()
  }

  stop(): void {
    this.closed = true
    this.controller.abort()
  }

  private async loop(): Promise<void> {
    let failures = 0
    while (!this.closed) {
      this.options.emit({
        type: 'connection',
        state: failures === 0 ? 'connecting' : 'retrying',
      })
      try {
        await this.open()
        if (this.closed) break
        // A clean end without a `done` frame means the connection dropped.
        failures += 1
      } catch (error) {
        if (this.closed || this.controller.signal.aborted) break
        if (error instanceof CapyApiError && (error.status === 401 || error.status === 403)) {
          this.options.emit({ type: 'error', code: 'unauthorized', message: error.message })
          this.closed = true
          break
        }
        failures += 1
        this.options.emit({ type: 'connection', state: 'retrying', detail: String(error) })
      }
      if (this.closed) break
      const delay = Math.min(this.retryMs * 2 ** Math.max(0, failures - 1), MAX_BACKOFF_MS)
      await new Promise((resolve) => setTimeout(resolve, delay))
    }
    this.options.emit({ type: 'connection', state: 'closed' })
  }

  private async open(): Promise<void> {
    const res = await this.options.client.stream(this.options.threadId, this.controller.signal, this.lastEventId)
    if (!res.ok || !res.body) {
      const tag = res.status === 401 ? 'capy/Unauthorized' : `capy/Http${res.status}`
      throw new CapyApiError(res.status, tag, `Stream failed with ${res.status}`)
    }
    this.options.emit({ type: 'connection', state: 'open' })

    const reader = res.body.getReader()
    const decoder = new TextDecoder()
    let buffer = ''

    while (!this.closed) {
      const { done, value } = await reader.read()
      if (done) break
      buffer += decoder.decode(value, { stream: true })

      let boundary = buffer.search(/\r?\n\r?\n/)
      while (boundary !== -1) {
        const raw = buffer.slice(0, boundary)
        const skip = buffer.startsWith('\r\n\r\n', boundary) ? 4 : buffer[boundary] === '\r' ? 4 : 2
        buffer = buffer.slice(boundary + skip)
        const frame = this.parse(raw)
        if (frame) this.handle(frame)
        if (this.closed) {
          await reader.cancel().catch(() => undefined)
          return
        }
        boundary = buffer.search(/\r?\n\r?\n/)
      }
    }
    await reader.cancel().catch(() => undefined)
  }

  private parse(raw: string): Frame | null {
    let event = 'message'
    let data = ''
    let id: string | undefined
    for (const line of raw.split(/\r?\n/)) {
      if (!line || line.startsWith(':')) continue
      const colon = line.indexOf(':')
      const field = colon === -1 ? line : line.slice(0, colon)
      const value = colon === -1 ? '' : line.slice(colon + 1).replace(/^ /, '')
      if (field === 'event') event = value
      else if (field === 'data') data += (data ? '\n' : '') + value
      else if (field === 'id') id = value
      else if (field === 'retry') {
        const parsed = Number(value)
        if (Number.isFinite(parsed) && parsed > 0) this.retryMs = parsed
      }
    }
    if (!data) return null
    return { event, data, id }
  }

  private handle(frame: Frame): void {
    let payload: Record<string, unknown>
    try {
      payload = JSON.parse(frame.data) as Record<string, unknown>
    } catch {
      return
    }
    if (frame.id) this.lastEventId = frame.id

    switch (frame.event) {
      case 'status':
        this.options.emit({
          type: 'status',
          threadId: String(payload.threadId ?? this.options.threadId),
          status: payload.status as ThreadStatus,
        })
        break
      case 'transcript':
        this.options.emit({ type: 'transcript', message: payload as unknown as Message })
        break
      case 'run':
        this.options.emit({ type: 'run', phase: payload.phase === 'end' ? 'end' : 'start' })
        break
      case 'turn':
        if (payload.phase === 'end') {
          const raw = payload.outcome
          const outcome = raw === 'aborted' ? 'aborted' : raw === 'dropped' ? 'dropped' : 'settled'
          this.options.emit({ type: 'turn', phase: 'end', outcome })
        } else {
          this.options.emit({ type: 'turn', phase: 'start' })
        }
        break
      case 'assistant':
        this.options.emit({
          type: 'assistant',
          callId: String(payload.callId ?? ''),
          text: String(payload.text ?? ''),
        })
        break
      case 'tool_call':
        this.options.emit({
          type: 'tool_call',
          callId: String(payload.callId ?? ''),
          name: String(payload.name ?? 'tool'),
          text: String(payload.text ?? ''),
        })
        break
      case 'heartbeat':
        break
      case 'done':
        this.closed = true
        this.options.emit({ type: 'done' })
        break
      case 'error':
        this.closed = true
        this.options.emit({
          type: 'error',
          code: String(payload.code ?? 'internal'),
          message: String(payload.message ?? 'Stream error'),
        })
        break
      default:
        // Unknown events are ignored on purpose: the vocabulary grows over time.
        break
    }
  }
}
