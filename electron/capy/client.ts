import type {
  AttachmentPage,
  Automation,
  AutomationInput,
  CreateThreadInput,
  Delivery,
  Message,
  ModelList,
  Project,
  Subagent,
  SubagentPage,
  Thread,
  ThreadPage,
  TranscriptPage,
  UploadedFile,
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

const MEDIA_TYPES: Record<string, string> = {
  png: 'image/png',
  jpg: 'image/jpeg',
  jpeg: 'image/jpeg',
  gif: 'image/gif',
  webp: 'image/webp',
  pdf: 'application/pdf',
  mp4: 'video/mp4',
  mov: 'video/quicktime',
  txt: 'text/plain',
  md: 'text/markdown',
  json: 'application/json',
  csv: 'text/csv',
  zip: 'application/zip',
}

function guessMediaType(path: string): string {
  const extension = path.split('.').pop()?.toLowerCase() ?? ''
  return MEDIA_TYPES[extension] ?? 'application/octet-stream'
}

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

  sendMessage(
    threadId: string,
    text: string,
    delivery: Delivery,
    clientKey: string,
    modelId?: string | null,
    files?: UploadedFile[],
  ) {
    const body: Record<string, unknown> = { text, delivery, clientKey }
    if (modelId) body.model = { modelId }
    if (files?.length) body.files = files.map((file) => ({ fileId: file.fileId, name: file.name }))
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

  // ---- subagents
  listSubagents(threadId: string) {
    return this.request<SubagentPage>(`/threads/${threadId}/subagents?limit=50`)
  }

  getSubagent(subagentId: string) {
    return this.request<Subagent>(`/subagents/${subagentId}`)
  }

  subagentMessages(subagentId: string) {
    return this.request<{ items: Message[] }>(`/subagents/${subagentId}/messages?limit=100`)
  }

  // ---- attachments
  listAttachments(threadId: string) {
    return this.request<AttachmentPage>(`/threads/${threadId}/attachments?limit=50`)
  }

  async downloadAttachment(threadId: string, fileId: string): Promise<{ bytes: Buffer; mediaType: string }> {
    const res = await fetch(`${this.baseUrl}/threads/${threadId}/attachments/${fileId}/download`, {
      headers: this.headers(),
      redirect: 'follow',
    })
    if (!res.ok) throw await errorFrom(res)
    const mediaType = res.headers.get('content-type') ?? 'application/octet-stream'
    return { bytes: Buffer.from(await res.arrayBuffer()), mediaType }
  }

  // ---- thread state
  pinThreads(threadIds: string[]) {
    return this.request<{ updated: number }>('/threads/pin', {
      method: 'POST',
      body: JSON.stringify({ threadIds }),
    })
  }

  markUnread(threadId: string) {
    return this.request<Thread>(`/threads/${threadId}/unread`, { method: 'PUT' })
  }

  regenerateTitle(threadId: string) {
    return this.request<Thread>(`/threads/${threadId}/regenerate-title`, { method: 'POST' })
  }

  unarchiveThread(threadId: string) {
    return this.request<{ id: string }>(`/threads/${threadId}/unarchive`, { method: 'POST' })
  }

  // ---- files
  async uploadFiles(paths: string[]): Promise<UploadedFile[]> {
    const { readFile, stat } = await import('node:fs/promises')
    const { basename } = await import('node:path')
    const prepared = await Promise.all(
      paths.map(async (path) => {
        const info = await stat(path)
        return {
          path,
          name: basename(path),
          mediaType: guessMediaType(path),
          sizeBytes: info.size,
        }
      }),
    )
    const answer = await this.request<{ targets: Array<{ fileId: string; url: string }> }>('/files', {
      method: 'POST',
      body: JSON.stringify({
        files: prepared.map(({ name, mediaType, sizeBytes }) => ({ name, mediaType, sizeBytes })),
      }),
    })
    const uploaded: UploadedFile[] = []
    for (const [index, preparedFile] of prepared.entries()) {
      const target = answer.targets[index]
      if (!target) continue
      const bytes = await readFile(preparedFile.path)
      const put = await fetch(target.url, {
        method: 'PUT',
        headers: { 'Content-Type': preparedFile.mediaType, 'Content-Length': String(bytes.byteLength) },
        body: bytes,
      })
      if (!put.ok) throw new CapyApiError(put.status, 'capy/UploadFailed', `Upload of ${preparedFile.name} failed`)
      uploaded.push({ fileId: target.fileId, name: preparedFile.name })
    }
    return uploaded
  }

  // ---- projects & automations
  listProjects() {
    return this.request<{ items: Project[] }>('/projects')
  }

  listAutomations() {
    return this.request<{ items: Automation[]; cursor: string | null }>('/automations?limit=50')
  }

  createAutomation(input: AutomationInput & { requestId: string }) {
    return this.request<Automation>('/automations', { method: 'POST', body: JSON.stringify(input) })
  }

  /** Raw SSE response; the caller parses frames. */
  stream(threadId: string, signal: AbortSignal, lastEventId: string | null) {
    const headers = this.headers({ Accept: 'text/event-stream' })
    if (lastEventId) headers['Last-Event-ID'] = lastEventId
    return fetch(`${this.baseUrl}/threads/${threadId}/stream`, { headers, signal })
  }
}
