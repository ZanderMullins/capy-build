import type {
  Automation,
  AutomationTrigger,
  Delivery,
  EnvVar,
  Folder,
  Issue,
  IssueState,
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
import { ops, type OpInput } from './ops'
import { ApiError } from './errors'
import { isOfflineError, outbox } from './queue'

export { ApiError }
export { ops }

/** Every operation the platform documents, callable by its OpenAPI id. */
export const raw = ops.call

const query = (params: Record<string, string | number | undefined | null>): string => {
  const search = new URLSearchParams()
  for (const [key, value] of Object.entries(params)) {
    if (value !== undefined && value !== null && value !== '') search.set(key, String(value))
  }
  const qs = search.toString()
  return qs ? `?${qs}` : ''
}

/** Shapes the platform leaves open-ended; typed loosely so call sites stay flexible. */
const loose = <T,>(promise: Promise<T>): Promise<any> => promise as Promise<any>

const uuid = () =>
  typeof crypto !== 'undefined' && 'randomUUID' in crypto
    ? crypto.randomUUID()
    : `${Date.now().toString(16)}-${Math.random().toString(16).slice(2)}`

export const api = {
  raw,
  threads: {
    list: (params: { limit?: number; cursor?: string | null; projectId?: string } = {}) =>
      ops.threads.list({
        limit: params.limit ?? 50,
        cursor: params.cursor ?? undefined,
        projectId: params.projectId,
      }) as Promise<ThreadPage>,
    get: (id: string) => ops.threads.get({ threadId: id }) as Promise<Thread>,
    messages: (id: string, params: { limit?: number; before?: string; after?: string } = {}) =>
      ops.messages.list({ threadId: id, ...params }) as Promise<TranscriptPage>,
    create: (input: {
      message: string
      title?: string
      modelId?: string | null
      machineSize?: MachineSize
      projectId?: string | null
      dockId?: string | null
    }) =>
      ops.threads.create({
        body: {
          requestId: uuid(),
          message: input.message,
          title: input.title,
          machineSize: input.machineSize,
          projectId: input.projectId ?? undefined,
          dockId: input.dockId ?? undefined,
          model: input.modelId ? { modelId: input.modelId } : undefined,
        },
      }) as Promise<Thread>,
    send: async (
      id: string,
      text: string,
      delivery: Delivery,
      modelId?: string | null,
      editOf?: string | null,
      files?: Array<{ fileId: string; name: string }>,
    ): Promise<{ id: string; queued?: boolean }> => {
      const body = {
        text,
        delivery,
        clientKey: uuid(),
        model: modelId ? { modelId } : undefined,
        editOf: editOf ?? undefined,
        files: files?.length ? files : undefined,
      }
      try {
        return (await ops.messages.send({ threadId: id, body })) as { id: string }
      } catch (error) {
        if (!isOfflineError(error)) throw error
        const item = outbox.enqueue('messages.send', { threadId: id, body }, `Message queued for ${id}`)
        return { id: item.id, queued: true }
      }
    },
    versions: (id: string, eventId: string) =>
      ops.messages.versions({ threadId: id, eventId }) as Promise<{
        items: Array<{ id: string; text: string; createdAt: string }>
      }>,
    cancelMessage: (id: string, eventId: string) => ops.messages.cancel({ threadId: id, eventId }),
    sendNow: (id: string, eventId: string) => ops.messages.sendNow({ threadId: id, eventId }),
    interrupt: (id: string) => ops.messages.interrupt({ threadId: id }) as Promise<{ id: string }>,
    archive: (id: string) => ops.threads.archive({ threadId: id }) as Promise<{ id: string }>,
    unarchive: (id: string) => ops.threads.unarchive({ threadId: id }) as Promise<{ id: string }>,
    rename: (id: string, title: string) => ops.threads.rename({ threadId: id, body: { title } }) as Promise<Thread>,
    pin: (ids: string[]) => ops.threads.pin({ body: { threadIds: ids } }) as Promise<{ updated: number }>,
    unpin: (ids: string[]) => ops.threads.unpin({ body: { threadIds: ids } }) as Promise<{ updated: number }>,
    unread: (id: string) => ops.threads.unread({ threadId: id }) as Promise<Thread>,
    read: (id: string) => ops.threads.read({ threadId: id }) as Promise<Thread>,
    subscribe: (id: string) => ops.threads.subscribe({ threadId: id }),
    unsubscribe: (id: string) => ops.threads.unsubscribe({ threadId: id }),
    join: (id: string) => ops.threads.join({ threadId: id }),
    leave: (id: string) => ops.threads.leave({ threadId: id }),
    takeover: (id: string) => ops.threads.takeover({ threadId: id }),
    regenerateTitle: (id: string) => ops.threads.regenerateTitle({ threadId: id }) as Promise<Thread>,
    attachProject: (id: string, projectId: string) =>
      ops.threads.attachProject({ threadId: id, body: { projectId } }) as Promise<Thread>,
    detachProject: (id: string) => ops.threads.detachProject({ threadId: id }) as Promise<Thread>,
    subagents: (id: string, params: { limit?: number; after?: string } = {}) =>
      ops.subagents.list({ threadId: id, ...params }) as Promise<{ items: Subagent[] }>,
    tasks: (id: string, params: { limit?: number; after?: string } = {}) =>
      ops.tasks.list({ threadId: id, ...params }) as Promise<{ items: Array<{ id: string; status: string }> }>,
    streamUrl: (id: string, params: { after?: string; until?: string; frames?: string } = {}) =>
      `/api/capy/threads/${id}/stream${query(params)}`,
  },
  subagents: {
    list: (threadId: string) => ops.subagents.list({ threadId, limit: 50 }) as Promise<{ items: Subagent[] }>,
    get: (subagentId: string) => ops.subagents.get({ subagentId }),
    messages: (subagentId: string) =>
      ops.subagents.messages({ subagentId, limit: 100 }) as Promise<{ items: Message[] }>,
    streamUrl: (subagentId: string) => `/api/capy/subagents/${subagentId}/stream`,
  },
  tasks: {
    get: (taskId: string) => ops.tasks.get({ taskId }),
    messages: (taskId: string, params: { limit?: number; after?: string } = {}) =>
      ops.tasks.messages({ taskId, ...params }) as Promise<{ items: Message[] }>,
    streamUrl: (taskId: string) => `/api/capy/tasks/${taskId}/stream`,
  },
  attachments: {
    list: (threadId: string) =>
      ops.attachments.list({ threadId, limit: 50 }) as Promise<{ items: ThreadAttachment[] }>,
    download: (threadId: string, fileId: string) =>
      ops.attachments.download({ threadId, fileId }) as Promise<{ url: string; expiresAt: string }>,
    downloadUrl: (threadId: string, fileId: string) => `/api/capy/threads/${threadId}/attachments/${fileId}/download`,
  },
  models: {
    list: () => ops.models.list() as Promise<ModelList>,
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
    balance: () => ops.usage.balance() as Promise<UsageBalance>,
    series: (params: {
      from?: string
      to?: string
      granularity?: 'day' | 'hour'
      groupBy?: string
      limit?: number
    } = {}) => ops.usage.series(params as OpInput) as Promise<UsageSeries>,
    report: (from: string, to: string) => ops.usage.get({ from, to }) as Promise<UsageReport>,
  },
  users: {
    list: () => ops.users.list() as Promise<{ items: Array<{ id: string; name: string; email: string }> }>,
  },
  docks: {
    list: () => ops.docks.list() as Promise<{ items: Array<Record<string, unknown>> }>,
  },
  projects: {
    list: () => ops.projects.list() as Promise<{ items: Project[] }>,
    get: (projectId: string) => ops.projects.get({ projectId }) as Promise<Project>,
    envVars: (projectId: string) =>
      ops.projects.listEnvironmentVariables({ projectId }) as Promise<{ items: EnvVar[] }>,
    setEnvVars: (projectId: string, variables: Array<{ name: string; value: string; description?: string }>) =>
      ops.projects.setEnvironmentVariables({ projectId, body: { variables } }),
    deleteEnvVar: (projectId: string, names: string[]) =>
      ops.projects.deleteEnvironmentVariables({ projectId, body: { names } }),
  },
  captains: {
    list: () => ops.captains.list() as Promise<{ items: Array<Record<string, unknown>> }>,
    get: (captainId: string) => loose(ops.captains.get({ captainId })),
    create: (input: { name: string; brief?: string; projectId?: string }) =>
      loose(ops.captains.create({ body: { ...input, requestId: uuid() } })),
    crew: (captainId: string) => loose(ops.captains.crew({ captainId })),
    addCrew: (captainId: string, threadId: string) => ops.captains.addCrew({ captainId, body: { threadId } }),
    removeCrew: (captainId: string, threadId: string) => ops.captains.removeCrew({ captainId, threadId }),
    digest: (captainId: string) => loose(ops.captains.digest({ captainId })),
  },
  reviews: {
    start: (input: { repo: string; prNumber: number; effort?: string; tier?: string }) =>
      ops.reviews.start({
        body: { ...input, idempotencyKey: uuid() },
      }) as Promise<{ reviewId: string; requestId: string; threadId: string; headSha: string }>,
    round: (requestId: string) => loose(ops.reviews.round({ requestId })),
    pull: (repo: string, prNumber: number) => loose(ops.reviews.pull({ repo, prNumber })),
    settings: (repo?: string) => loose(ops.reviews.settings(repo ? { repo } : {})),
    configure: (body: Record<string, unknown>) => ops.reviews.configure({ body }),
    setFindingStatus: (
      repo: string,
      prNumber: number,
      updates: Array<{ findingId: string; status: 'open' | 'resolved' | 'irrelevant'; reason?: string }>,
    ) => ops.reviews.updateFindingStatuses({ body: { repo, prNumber, updates } }),
    billingTransfer: (repo: string) => ops.reviews.billingTransfer({ repo }),
    offerBillingTransfer: (body: Record<string, unknown>) => ops.reviews.offerBillingTransfer({ body }),
    acceptBillingTransfer: (body: Record<string, unknown>) => ops.reviews.acceptBillingTransfer({ body }),
    declineBillingTransfer: (body: Record<string, unknown>) => ops.reviews.declineBillingTransfer({ body }),
    cancelBillingTransfer: (body: Record<string, unknown>) => ops.reviews.cancelBillingTransfer({ body }),
  },
  reviewRules: {
    list: (params: { repo?: string; limit?: number; cursor?: string } = {}) => ops.reviewRules.list(params),
    get: (id: string) => ops.reviewRules.get({ id }),
    create: (body: Record<string, unknown>) => ops.reviewRules.create({ body }),
    update: (id: string, body: Record<string, unknown>) => ops.reviewRules.update({ id, body }),
    remove: (id: string) => ops.reviewRules.remove({ id }),
  },
  reviewFilters: {
    rules: () => ops.reviewFilters.listRules(),
    createRule: (body: Record<string, unknown>) => ops.reviewFilters.createRule({ body }),
    updateRule: (id: string, body: Record<string, unknown>) => ops.reviewFilters.updateRule({ id, body }),
    deleteRule: (id: string) => ops.reviewFilters.deleteRule({ id }),
    ignorePaths: () => ops.reviewFilters.listIgnorePaths(),
    createIgnorePaths: (body: Record<string, unknown>) => ops.reviewFilters.createIgnorePaths({ body }),
    updateIgnorePaths: (id: string, body: Record<string, unknown>) => ops.reviewFilters.updateIgnorePaths({ id, body }),
    deleteIgnorePaths: (id: string) => ops.reviewFilters.deleteIgnorePaths({ id }),
  },
  issues: {
    list: (params: { projectId?: string; search?: string; limit?: number; cursor?: string; stateIds?: string[] } = {}) =>
      ops.issues.list({ limit: 60, ...params }) as Promise<{ items: Issue[]; cursor: string | null }>,
    get: (code: string) => loose(ops.issues.get({ code })),
    create: (input: { projectId: string; title: string; description?: string; priority?: string; stateId?: string }) =>
      ops.issues.create({ body: input }) as Promise<Issue>,
    update: (code: string, patch: Record<string, unknown>) => loose(ops.issues.update({ code, body: patch })),
    comments: (code: string) => loose(ops.issues.comments({ code })) as Promise<{ items: Array<{ id: string }> }>,
    comment: (code: string, body: string) => ops.issues.comment({ code, body: { body } }),
    timeline: (code: string) => loose(ops.issues.timeline({ code })),
    relations: (code: string) => ops.issues.relations({ code }),
    relate: (code: string, body: Record<string, unknown>) => ops.issues.relate({ code, body }),
    unrelate: (code: string, body: Record<string, unknown>) => ops.issues.unrelate({ code, body }),
    link: (code: string, body: Record<string, unknown>) => ops.issues.link({ code, body }),
    unlink: (code: string, body: Record<string, unknown>) => ops.issues.unlink({ code, body }),
    downloadUrl: (code: string, fileId: string) => `/api/capy/issues/${code}/files/${fileId}/download`,
    states: () => ops.issues.states() as Promise<{ items: IssueState[] }>,
    createState: (body: Record<string, unknown>) => ops.issues.createState({ body }),
    updateState: (stateId: string, body: Record<string, unknown>) => ops.issues.updateState({ stateId, body }),
    deleteState: (stateId: string) => ops.issues.deleteState({ stateId }),
    defaultState: (stateId: string) => ops.issues.setDefaultState({ stateId }),
    reorderStates: (order: string[]) => ops.issues.reorderStates({ body: { order } }),
    labels: (params: { search?: string; limit?: number; cursor?: string } = {}) => ops.issues.labels(params),
    createLabel: (body: Record<string, unknown>) => ops.issues.createLabel({ body }),
    updateLabel: (labelId: string, body: Record<string, unknown>) => ops.issues.updateLabel({ labelId, body }),
    deleteLabel: (labelId: string) => ops.issues.deleteLabel({ labelId }),
    prefix: () => ops.issues.prefix(),
    setPrefix: (prefix: string) => ops.issues.setPrefix({ body: { prefix } }),
  },
  /** Older call sites used a separate namespace; kept so the UI keeps working. */
  issuesDetail: {
    get: (code: string) => loose(ops.issues.get({ code })),
    comments: (code: string) => loose(ops.issues.comments({ code })),
    timeline: (code: string) => loose(ops.issues.timeline({ code })),
    comment: (code: string, body: string) => loose(ops.issues.comment({ code, body: { body } })),
    update: (code: string, patch: Record<string, unknown>) => loose(ops.issues.update({ code, body: patch })),
  },
  automations: {
    list: (params: { projectId?: string; enabled?: boolean; limit?: number; cursor?: string } = {}) =>
      ops.automations.list({ limit: 50, ...params }) as Promise<{ items: Automation[] }>,
    get: (automationId: string) => ops.automations.get({ automationId }) as Promise<Automation>,
    create: (input: {
      projectId: string
      name: string
      description?: string
      prompt: string
      triggers: AutomationTrigger[]
      enabled?: boolean
    }) => ops.automations.create({ body: { ...input, requestId: uuid() } }) as Promise<Automation>,
    update: (automationId: string, patch: Record<string, unknown>) =>
      ops.automations.update({ automationId, body: patch }) as Promise<Automation>,
    enable: (automationId: string) => ops.automations.enable({ automationId }),
    disable: (automationId: string) => ops.automations.disable({ automationId }),
    remove: (automationId: string) => ops.automations.delete({ automationId }),
    restore: (automationId: string) => ops.automations.restore({ automationId }),
    trigger: (automationId: string, body: Record<string, unknown> = {}) =>
      ops.automations.trigger({ automationId, body }),
    runs: (automationId: string, params: { limit?: number } = {}) => ops.automations.listRuns({ automationId, ...params }),
    cancelRun: (automationId: string, runId: string) => ops.automations.cancelRun({ automationId, runId }),
    batches: (automationId: string, params: { limit?: number; cursor?: string; status?: string } = {}) =>
      ops.automations.listBatches({ automationId, ...params }),
    cancelBatch: (automationId: string, batchId: string) => ops.automations.cancelBatch({ automationId, batchId }),
    flushBatch: (automationId: string, batchId: string) => ops.automations.flushBatch({ automationId, batchId }),
    rotateWebhook: (automationId: string) => ops.automations.rotateWebhook({ automationId }),
  },
  folders: {
    list: () => ops.folders.list() as Promise<{ items: Folder[] }>,
    threads: (folderId: string, params: { limit?: number; after?: string } = {}) =>
      ops.folders.threads({ folderId, ...params }),
    file: (folderId: string, threadIds: string[]) =>
      ops.folders.file({ folderId, body: { threadIds } }) as Promise<{ filed: number }>,
    unfile: (folderId: string, threadIds: string[]) =>
      ops.folders.unfile({ folderId, body: { threadIds } }),
  },
  /** Older call sites used a separate namespace; kept so the UI keeps working. */
  reviewsMore: {
    setFindingStatus: (
      repo: string,
      prNumber: number,
      updates: Array<{ findingId: string; status: 'open' | 'resolved' | 'irrelevant'; reason?: string }>,
    ) => loose(ops.reviews.updateFindingStatuses({ body: { repo, prNumber, updates } })),
    rules: () => loose(ops.reviewRules.list()),
    settings: () => loose(ops.reviews.settings()),
  },
  /** Older call sites used a separate namespace; kept so the UI keeps working. */
  threadExtras: {
    subscribe: (id: string) => ops.threads.subscribe({ threadId: id }),
    unsubscribe: (id: string) => ops.threads.unsubscribe({ threadId: id }),
    join: (id: string) => ops.threads.join({ threadId: id }),
    takeover: (id: string) => ops.threads.takeover({ threadId: id }),
  },
}

export type Api = typeof api
