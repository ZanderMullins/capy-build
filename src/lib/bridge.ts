import type { AddonManifest, InstalledAddon, RegistryEntry } from '@shared/addon'
import type {
  AttachmentPage,
  AuthState,
  Automation,
  AutomationInput,
  CreateThreadInput,
  Delivery,
  ModelList,
  Project,
  Settings,
  Message,
  StreamEvent,
  SubagentPage,
  Thread,
  ThreadPage,
  TranscriptPage,
  UploadedFile,
  UsageBalance,
  UsageReport,
  UsageSeries,
} from '@shared/types'

type Envelope<T> = { ok: true; data: T } | { ok: false; error: { tag: string; message: string; status?: number } }

export class BridgeError extends Error {
  constructor(
    readonly tag: string,
    message: string,
    readonly status?: number,
  ) {
    super(message)
    this.name = 'BridgeError'
  }
}

interface CapyBridge {
  auth: {
    status: () => Promise<unknown>
    login: (key: string) => Promise<unknown>
    logout: () => Promise<unknown>
  }
  settings: { get: () => Promise<unknown>; update: (patch: Partial<Settings>) => Promise<unknown> }
  threads: {
    list: (params: { limit?: number; cursor?: string | null }) => Promise<unknown>
    get: (id: string) => Promise<unknown>
    messages: (id: string, params: { limit?: number; before?: string; after?: string }) => Promise<unknown>
    create: (input: CreateThreadInput) => Promise<unknown>
    send: (id: string, text: string, delivery: Delivery, modelId?: string | null, files?: UploadedFile[]) => Promise<unknown>
    interrupt: (id: string) => Promise<unknown>
    archive: (id: string) => Promise<unknown>
    unarchive: (id: string) => Promise<unknown>
    rename: (id: string, title: string) => Promise<unknown>
    pin: (ids: string[]) => Promise<unknown>
    unread: (id: string) => Promise<unknown>
    regenerateTitle: (id: string) => Promise<unknown>
  }
  subagents: {
    list: (threadId: string) => Promise<unknown>
    messages: (subagentId: string) => Promise<unknown>
  }
  attachments: {
    list: (threadId: string) => Promise<unknown>
    download: (threadId: string, fileId: string, name: string) => Promise<unknown>
    pick: () => Promise<unknown>
  }
  projects: { list: () => Promise<unknown> }
  automations: { list: () => Promise<unknown>; create: (input: unknown) => Promise<unknown> }
  models: { list: () => Promise<unknown> }
  usage: {
    balance: () => Promise<unknown>
    report: (params: { from: string; to: string }) => Promise<unknown>
    series: (params: { from?: string; to?: string; granularity?: 'day' | 'hour'; groupBy?: string }) => Promise<unknown>
  }
  stream: {
    start: (id: string) => Promise<unknown>
    stop: (id: string) => Promise<unknown>
    onEvent: (cb: (payload: { threadId: string; event: StreamEvent }) => void) => () => void
  }
  addons: {
    registry: () => Promise<unknown>
    installed: () => Promise<unknown>
    install: (slug: string) => Promise<unknown>
    uninstall: (slug: string) => Promise<unknown>
    toggle: (slug: string, enabled: boolean) => Promise<unknown>
    ui: () => Promise<unknown>
  }
  app: {
    openExternal: (url: string) => Promise<unknown>
    showInFolder: (path: string) => Promise<unknown>
    saveFile: (name: string, content: string) => Promise<unknown>
    info: () => Promise<unknown>
    onCommand: (cb: (command: string) => void) => () => void
    onOpenThread: (cb: (threadId: string) => void) => () => void
  }
  updates: {
    status: () => Promise<unknown>
    check: () => Promise<unknown>
    install: () => Promise<unknown>
    onStatus: (cb: (status: UpdateStatus) => void) => () => void
  }
}

export type UpdateStatus =
  | { state: 'idle' }
  | { state: 'checking' }
  | { state: 'available'; version: string; notes?: string }
  | { state: 'downloading'; percent: number }
  | { state: 'ready'; version: string }
  | { state: 'error'; message: string }
  | { state: 'current'; version: string }
  | { state: 'disabled'; reason: string }

declare global {
  interface Window {
    capy?: CapyBridge
  }
}

export const hasBridge = (): boolean => typeof window !== 'undefined' && Boolean(window.capy)

async function unwrap<T>(promise: Promise<unknown>): Promise<T> {
  const res = (await promise) as Envelope<T>
  if (!res || typeof res !== 'object' || !('ok' in res)) {
    throw new BridgeError('capybuild/NoBridge', 'The desktop bridge is unavailable.')
  }
  if (!res.ok) throw new BridgeError(res.error.tag, res.error.message, res.error.status)
  return res.data
}

function raw(): CapyBridge {
  if (!window.capy) {
    throw new BridgeError(
      'capybuild/NoBridge',
      'The desktop bridge is unavailable. Launch Capy Build with "npm run dev" so the Electron main process provides it.',
    )
  }
  return window.capy
}

export const api = {
  auth: {
    status: () => unwrap<AuthState>(raw().auth.status()),
    login: (key: string) => unwrap<AuthState>(raw().auth.login(key)),
    logout: () => unwrap<AuthState>(raw().auth.logout()),
  },
  settings: {
    get: () => unwrap<Settings>(raw().settings.get()),
    update: (patch: Partial<Settings>) => unwrap<Settings>(raw().settings.update(patch)),
  },
  threads: {
    list: (params: { limit?: number; cursor?: string | null } = {}) => unwrap<ThreadPage>(raw().threads.list(params)),
    get: (id: string) => unwrap<Thread>(raw().threads.get(id)),
    messages: (id: string, params: { limit?: number; before?: string; after?: string } = {}) =>
      unwrap<TranscriptPage>(raw().threads.messages(id, params)),
    create: (input: CreateThreadInput) => unwrap<Thread>(raw().threads.create(input)),
    send: (id: string, text: string, delivery: Delivery, modelId?: string | null, files?: UploadedFile[]) =>
      unwrap<{ id: string }>(raw().threads.send(id, text, delivery, modelId, files)),
    interrupt: (id: string) => unwrap<{ id: string }>(raw().threads.interrupt(id)),
    archive: (id: string) => unwrap<{ id: string }>(raw().threads.archive(id)),
    unarchive: (id: string) => unwrap<{ id: string }>(raw().threads.unarchive(id)),
    rename: (id: string, title: string) => unwrap<Thread>(raw().threads.rename(id, title)),
    pin: (ids: string[]) => unwrap<{ pinned: string[] }>(raw().threads.pin(ids)),
    unread: (id: string) => unwrap<Thread>(raw().threads.unread(id)),
    regenerateTitle: (id: string) => unwrap<Thread>(raw().threads.regenerateTitle(id)),
  },
  subagents: {
    list: (threadId: string) => unwrap<SubagentPage>(raw().subagents.list(threadId)),
    messages: (subagentId: string) => unwrap<{ items: Message[] }>(raw().subagents.messages(subagentId)),
  },
  attachments: {
    list: (threadId: string) => unwrap<AttachmentPage>(raw().attachments.list(threadId)),
    download: (threadId: string, fileId: string, name: string) =>
      unwrap<{ path: string }>(raw().attachments.download(threadId, fileId, name)),
    pick: () => unwrap<{ files: UploadedFile[] }>(raw().attachments.pick()),
  },
  projects: {
    list: () => unwrap<{ items: Project[] }>(raw().projects.list()),
  },
  automations: {
    list: () => unwrap<{ items: Automation[]; cursor: string | null }>(raw().automations.list()),
    create: (input: AutomationInput) => unwrap<Automation>(raw().automations.create(input)),
  },
  models: {
    list: () => unwrap<ModelList>(raw().models.list()),
  },
  usage: {
    balance: () => unwrap<UsageBalance>(raw().usage.balance()),
    report: (from: string, to: string) => unwrap<UsageReport>(raw().usage.report({ from, to })),
    series: (params: { from?: string; to?: string; granularity?: 'day' | 'hour'; groupBy?: string }) =>
      unwrap<UsageSeries>(raw().usage.series(params)),
  },
  stream: {
    start: (id: string) => unwrap<{ streaming: boolean }>(raw().stream.start(id)),
    stop: (id: string) => unwrap<{ streaming: boolean }>(raw().stream.stop(id)),
    onEvent: (cb: (payload: { threadId: string; event: StreamEvent }) => void) => raw().stream.onEvent(cb),
  },
  addons: {
    registry: () => unwrap<RegistryEntry[]>(raw().addons.registry()),
    installed: () => unwrap<InstalledAddon[]>(raw().addons.installed()),
    install: (slug: string) => unwrap<RegistryEntry>(raw().addons.install(slug)),
    uninstall: (slug: string) => unwrap<InstalledAddon[]>(raw().addons.uninstall(slug)),
    toggle: (slug: string, enabled: boolean) => unwrap<InstalledAddon[]>(raw().addons.toggle(slug, enabled)),
    ui: () => unwrap<AddonManifest[]>(raw().addons.ui()),
  },
  app: {
    openExternal: (url: string) => unwrap<boolean>(raw().app.openExternal(url)),
    showInFolder: (path: string) => unwrap<boolean>(raw().app.showInFolder(path)),
    saveFile: (name: string, content: string) => unwrap<{ path: string }>(raw().app.saveFile(name, content)),
    info: () => unwrap<{ version: string; platform: string; encrypted: boolean }>(raw().app.info()),
    onCommand: (cb: (command: string) => void) => raw().app.onCommand(cb),
    onOpenThread: (cb: (threadId: string) => void) => raw().app.onOpenThread(cb),
  },
}
