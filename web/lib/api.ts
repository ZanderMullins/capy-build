import type {
  Automation,
  EnvVar,
  Folder,
  Issue,
  IssueState,
  AutomationTrigger,
  Delivery,
  MachineSize,
  Message,
  ModelList,
  Project,
  Subagent,
  Thread,
  ThreadAttachment,
  ThreadPage,
  TranscriptPage,
  UsageBalance,
  UsageReport,
  UsageSeries,
} from './types'

export class ApiError extends Error {
  constructor(
    readonly status: number,
    readonly tag: string,
    message: string,
  ) {
    super(message)
    this.name = 'ApiError'
  }
}

async function call<T>(path: string, init: RequestInit = {}): Promise<T> {
  const { isLocal, localFetch } = await import('./local')
  const response = isLocal()
    ? await localFetch(path, init)
    : await fetch(`/api/capy${path}`, {
    ...init,
        headers: {
          ...(init.body ? { 'Content-Type': 'application/json' } : {}),
          ...(init.headers as Record<string, string> | undefined),
        },
      })
  if (!response.ok) {
    let tag = `capy/Http${response.status}`
    let message = response.statusText || `Request failed (${response.status})`
    try {
      const body = (await response.json()) as { _tag?: string; message?: string; error?: string }
      if (body._tag) tag = body._tag
      message = body.message ?? body.error ?? message
    } catch {
      /* not json */
    }
    throw new ApiError(response.status, tag, message)
  }
  const text = await response.text()
  return (text ? JSON.parse(text) : undefined) as T
}

const query = (params: Record<string, string | number | undefined | null>): string => {
  const search = new URLSearchParams()
  for (const [key, value] of Object.entries(params)) {
    if (value !== undefined && value !== null && value !== '') search.set(key, String(value))
  }
  const qs = search.toString()
  return qs ? `?${qs}` : ''
}

export const api = {
  threads: {
    list: (params: { limit?: number; cursor?: string | null } = {}) =>
      call<ThreadPage>(`/threads${query({ limit: params.limit ?? 50, cursor: params.cursor })}`),
    get: (id: string) => call<Thread>(`/threads/${id}`),
    messages: (id: string, params: { limit?: number; before?: string; after?: string } = {}) =>
      call<TranscriptPage>(`/threads/${id}/messages${query(params)}`),
    create: (input: {
      message: string
      title?: string
      modelId?: string | null
      machineSize?: MachineSize
      projectId?: string | null
    }) =>
      call<Thread>('/threads', {
        method: 'POST',
        body: JSON.stringify({
          requestId: crypto.randomUUID(),
          message: input.message,
          title: input.title,
          machineSize: input.machineSize,
          projectId: input.projectId ?? undefined,
          model: input.modelId ? { modelId: input.modelId } : undefined,
        }),
      }),
    send: (
      id: string,
      text: string,
      delivery: Delivery,
      modelId?: string | null,
      editOf?: string | null,
      files?: Array<{ fileId: string; name: string }>,
    ) =>
      call<{ id: string }>(`/threads/${id}/message`, {
        method: 'POST',
        body: JSON.stringify({
          text,
          delivery,
          clientKey: crypto.randomUUID(),
          model: modelId ? { modelId } : undefined,
          editOf: editOf ?? undefined,
          files: files?.length ? files : undefined,
        }),
      }),
    versions: (id: string, eventId: string) =>
      call<{ items: Array<{ id: string; text: string; createdAt: string }> }>(
        `/threads/${id}/messages/${eventId}/versions`,
      ),
    interrupt: (id: string) => call<{ id: string }>(`/threads/${id}/interrupt`, { method: 'POST' }),
    archive: (id: string) => call<{ id: string }>(`/threads/${id}/archive`, { method: 'POST' }),
    unarchive: (id: string) => call<{ id: string }>(`/threads/${id}/unarchive`, { method: 'POST' }),
    rename: (id: string, title: string) =>
      call<Thread>(`/threads/${id}`, { method: 'PATCH', body: JSON.stringify({ title }) }),
    pin: (ids: string[]) =>
      call<{ updated: number }>('/threads/pin', { method: 'POST', body: JSON.stringify({ threadIds: ids }) }),
    unread: (id: string) => call<Thread>(`/threads/${id}/unread`, { method: 'PUT' }),
    regenerateTitle: (id: string) => call<Thread>(`/threads/${id}/regenerate-title`, { method: 'POST' }),
  },
  subagents: {
    list: (threadId: string) => call<{ items: Subagent[] }>(`/threads/${threadId}/subagents?limit=50`),
    messages: (subagentId: string) => call<{ items: Message[] }>(`/subagents/${subagentId}/messages?limit=100`),
  },
  attachments: {
    list: (threadId: string) => call<{ items: ThreadAttachment[] }>(`/threads/${threadId}/attachments?limit=50`),
    downloadUrl: (threadId: string, fileId: string) => `/api/capy/threads/${threadId}/attachments/${fileId}/download`,
  },
  models: {
    list: () => call<ModelList>('/models'),
  },
  files: {
    upload: async (files: FileList | File[]): Promise<Array<{ fileId: string; name: string }>> => {
      const form = new FormData()
      for (const file of Array.from(files)) form.append('file', file)
      const response = await fetch('/api/files', { method: 'POST', body: form })
      const body = (await response.json()) as { files?: Array<{ fileId: string; name: string }>; error?: string }
      if (!response.ok) throw new ApiError(response.status, 'capy/UploadFailed', body.error ?? 'Upload failed')
      return body.files ?? []
    },
  },
  usage: {
    balance: () => call<UsageBalance>('/usage/balance'),
    series: (params: { from?: string; to?: string; granularity?: 'day' | 'hour'; groupBy?: string } = {}) =>
      call<UsageSeries>(`/usage/series${query(params)}`),
    report: (from: string, to: string) => call<UsageReport>(`/usage${query({ from, to })}`),
  },
  projects: {
    list: () => call<{ items: Project[] }>('/projects'),
    envVars: (projectId: string) =>
      call<{ items: EnvVar[] }>(`/projects/${projectId}/environment-variables`),
    setEnvVars: (projectId: string, variables: Array<{ name: string; value: string; description?: string }>) =>
      call<any>(`/projects/${projectId}/environment-variables`, {
        method: 'PUT',
        body: JSON.stringify({ variables }),
      }),
    deleteEnvVar: (projectId: string, names: string[]) =>
      call<any>(`/projects/${projectId}/environment-variables`, {
        method: 'DELETE',
        body: JSON.stringify({ names }),
      }),
  },
  captains: {
    list: () => call<{ items: any[] }>('/captains'),
    create: (input: { name: string; brief?: string; projectId?: string }) =>
      call<any>('/captains', {
        method: 'POST',
        body: JSON.stringify({ ...input, requestId: crypto.randomUUID() }),
      }),
    crew: (captainId: string) => call<{ items: any[] }>(`/captains/${captainId}/crew`),
    removeCrew: (captainId: string, threadId: string) =>
      call<any>(`/captains/${captainId}/crew/${threadId}`, { method: 'DELETE' }),
    digest: (captainId: string) => call<any>(`/captains/${captainId}/digest`),
  },
  reviews: {
    start: (input: { repo: string; prNumber: number; effort?: string; tier?: string }) =>
      call<{ reviewId: string; requestId: string; threadId: string; headSha: string }>('/reviews', {
        method: 'POST',
        body: JSON.stringify({ ...input, idempotencyKey: crypto.randomUUID() }),
      }),
    round: (requestId: string) => call<any>(`/reviews/rounds/${requestId}`),
    pull: (repo: string, prNumber: number) =>
      call<any>(`/reviews/pulls${query({ repo, prNumber })}`),
    settings: () => call<any>('/review-settings'),
  },
  reviewsMore: {
    setFindingStatus: (
      repo: string,
      prNumber: number,
      updates: Array<{ findingId: string; status: 'open' | 'resolved' | 'irrelevant'; reason?: string }>,
    ) =>
      call<any>('/reviews/findings/status', {
        method: 'POST',
        body: JSON.stringify({ repo, prNumber, updates }),
      }),
    rules: () => call<{ items: any[] }>('/review-rules'),
    settings: () => call<any>('/review-settings'),
  },
  issuesDetail: {
    get: (code: string) => call<any>(`/issues/${code}`),
    comments: (code: string) => call<{ items: any[] }>(`/issues/${code}/comments`),
    timeline: (code: string) => call<{ items: any[] }>(`/issues/${code}/timeline`),
    comment: (code: string, body: string) =>
      call<any>(`/issues/${code}/comments`, { method: 'POST', body: JSON.stringify({ body }) }),
    update: (code: string, patch: Record<string, unknown>) =>
      call<any>(`/issues/${code}`, { method: 'PATCH', body: JSON.stringify(patch) }),
  },
  threadExtras: {
    subscribe: (id: string) => call<any>(`/threads/${id}/subscribe`, { method: 'POST' }),
    unsubscribe: (id: string) => call<any>(`/threads/${id}/unsubscribe`, { method: 'POST' }),
    join: (id: string) => call<any>(`/threads/${id}/join`, { method: 'POST' }),
    takeover: (id: string) => call<any>(`/threads/${id}/takeover`, { method: 'POST' }),
  },
  folders: {
    list: () => call<{ items: Folder[] }>('/folders'),
    file: (folderId: string, threadIds: string[]) =>
      call<{ filed: number }>(`/folders/${folderId}/threads`, {
        method: 'POST',
        body: JSON.stringify({ threadIds }),
      }),
  },
  issues: {
    list: (projectId?: string) =>
      call<{ items: Issue[]; cursor: string | null }>(`/issues${query({ projectId, limit: 60 })}`),
    states: () => call<{ items: IssueState[] }>('/issue-states'),
    create: (input: { projectId: string; title: string; description?: string; priority?: string; stateId?: string }) =>
      call<Issue>('/issues', { method: 'POST', body: JSON.stringify(input) }),
  },
  automations: {
    list: () => call<{ items: Automation[] }>('/automations?limit=50'),
    create: (input: { projectId: string; name: string; description?: string; prompt: string; triggers: AutomationTrigger[] }) =>
      call<Automation>('/automations', {
        method: 'POST',
        body: JSON.stringify({ ...input, requestId: crypto.randomUUID() }),
      }),
  },
}
