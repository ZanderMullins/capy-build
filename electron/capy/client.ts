import type {
  CreateThreadInput,
  Delivery,
  ModelList,
  Thread,
  ThreadPage,
  TranscriptPage,
  UsageBalance,
  UsageReport,
  UsageSeries,
} from '../../shared/types'

export class CapyApiError extends Error {
  constructor(
    readonly status: number,
    readonly tag: string,
    message: string,
    readonly retryAfterSeconds?: number,
  ) {
    super(message)
    this.name = 'CapyApiError'
  }
}

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms))

async function errorFrom(res: Response): Promise<CapyApiError> {
  const retryAfter = Number(res.headers.get('retry-after') ?? '') || undefined
  let tag = `capy/Http${res.status}`
  let message = res.statusText || `Request failed with ${res.status}`
  try {
    const body = (await res.json()) as { _tag?: string; message?: string }
    if (body?._tag) tag = body._tag
    if (body?.message) message = body.message
  } catch {
    /* not every error is JSON */
  }
  return new CapyApiError(res.status, tag, message, retryAfter)
}

export interface CapyClientConfig {
  baseUrl: string
  apiKey: string
}

export class CapyClient {
  private readonly baseUrl: string
  private readonly apiKey: string

  constructor(config: CapyClientConfig) {
    this.baseUrl = config.baseUrl.replace(/\/+$/, '')
    this.apiKey = config.apiKey
  }

  private headers(extra: Record<string, string> = {}): Record<string, string> {
    return {
      Authorization: `Bearer ${this.apiKey}`,
      Accept: 'application/json',
      ...extra,
    }
  }

  private async request<T>(path: string, init: RequestInit = {}, attempt = 0): Promise<T> {
    const res = await fetch(`${this.baseUrl}${path}`, {
      ...init,
      headers: this.headers({
        ...(init.body ? { 'Content-Type': 'application/json' } : {}),
        ...((init.headers as Record<string, string>) ?? {}),
      }),
    })
    if (res.status === 429 && attempt < 2) {
      const wait = Number(res.headers.get('retry-after') ?? '2') || 2
      await sleep(Math.min(wait, 30) * 1000)
      return this.request<T>(path, init, attempt + 1)
    }
    if (!res.ok) throw await errorFrom(res)
    if (res.status === 204) return undefined as T
    const text = await res.text()
    return (text ? JSON.parse(text) : undefined) as T
  }

  private query(params: Record<string, string | number | undefined>): string {
    const search = new URLSearchParams()
    for (const [key, value] of Object.entries(params)) {
      if (value !== undefined && value !== null && value !== '') search.set(key, String(value))
    }
    const qs = search.toString()
    return qs ? `?${qs}` : ''
  }

  listThreads(params: { limit?: number; cursor?: string | null; projectId?: string | null } = {}) {
    return this.request<ThreadPage>(
      `/threads${this.query({ limit: params.limit ?? 40, cursor: params.cursor ?? undefined, projectId: params.projectId ?? undefined })}`,
    )
  }

  getThread(threadId: string) {
    return this.request<Thread>(`/threads/${threadId}`)
  }

  createThread(input: CreateThreadInput & { requestId: string }) {
    const body: Record<string, unknown> = {
      requestId: input.requestId,
      message: input.message,
    }
    if (input.title) body.title = input.title
    if (input.modelId) body.model = { modelId: input.modelId }
    if (input.machineSize) body.machineSize = input.machineSize
    if (input.projectId) body.projectId = input.projectId
    return this.request<Thread>('/threads', { method: 'POST', body: JSON.stringify(body) })
  }

  listMessages(threadId: string, params: { limit?: number; before?: string; after?: string } = {}) {
    return this.request<TranscriptPage>(
      `/threads/${threadId}/messages${this.query({ limit: params.limit ?? 60, before: params.before, after: params.after })}`,
    )
  }

  sendMessage(threadId: string, text: string, delivery: Delivery, clientKey: string, modelId?: string | null) {
    const body: Record<string, unknown> = { text, delivery, clientKey }
    if (modelId) body.model = { modelId }
    return this.request<{ id: string; deduped: boolean }>(`/threads/${threadId}/message`, {
      method: 'POST',
      body: JSON.stringify(body),
    })
  }

  interrupt(threadId: string) {
    return this.request<{ id: string; deduped: boolean }>(`/threads/${threadId}/interrupt`, { method: 'POST' })
  }

  archiveThread(threadId: string) {
    return this.request<{ id: string }>(`/threads/${threadId}/archive`, { method: 'POST' })
  }

  renameThread(threadId: string, title: string) {
    return this.request<Thread>(`/threads/${threadId}`, { method: 'PATCH', body: JSON.stringify({ title }) })
  }

  listModels() {
    return this.request<ModelList>('/models')
  }

  usageBalance() {
    return this.request<UsageBalance>('/usage/balance')
  }

  usageReport(params: { from: string; to: string }) {
    return this.request<UsageReport>(`/usage${this.query(params)}`)
  }

  usageSeries(params: { from?: string; to?: string; granularity?: 'day' | 'hour'; groupBy?: string }) {
    return this.request<UsageSeries>(`/usage/series${this.query(params)}`)
  }

  /** Raw SSE response; the caller parses frames. */
  stream(threadId: string, signal: AbortSignal, lastEventId: string | null) {
    const headers = this.headers({ Accept: 'text/event-stream' })
    if (lastEventId) headers['Last-Event-ID'] = lastEventId
    return fetch(`${this.baseUrl}/threads/${threadId}/stream`, { headers, signal })
  }
}
