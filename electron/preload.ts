import { contextBridge, ipcRenderer } from 'electron'

const invoke = (channel: string, ...args: unknown[]): Promise<unknown> => ipcRenderer.invoke(channel, ...args)

contextBridge.exposeInMainWorld('capy', {
  auth: {
    status: () => invoke('auth:status'),
    login: (apiKey: string) => invoke('auth:login', apiKey),
    logout: () => invoke('auth:logout'),
  },
  settings: {
    get: () => invoke('settings:get'),
    update: (patch: unknown) => invoke('settings:update', patch),
  },
  threads: {
    list: (params: unknown) => invoke('threads:list', params),
    get: (threadId: string) => invoke('threads:get', threadId),
    messages: (threadId: string, params: unknown) => invoke('threads:messages', threadId, params),
    create: (input: unknown) => invoke('threads:create', input),
    send: (threadId: string, text: string, delivery: string, modelId?: string | null, files?: unknown) =>
      invoke('threads:send', threadId, text, delivery, modelId, files),
    interrupt: (threadId: string) => invoke('threads:interrupt', threadId),
    archive: (threadId: string) => invoke('threads:archive', threadId),
    unarchive: (threadId: string) => invoke('threads:unarchive', threadId),
    rename: (threadId: string, title: string) => invoke('threads:rename', threadId, title),
    pin: (threadIds: string[]) => invoke('threads:pin', threadIds),
    unread: (threadId: string) => invoke('threads:unread', threadId),
    regenerateTitle: (threadId: string) => invoke('threads:regenerate-title', threadId),
  },
  subagents: {
    list: (threadId: string) => invoke('subagents:list', threadId),
    messages: (subagentId: string) => invoke('subagents:messages', subagentId),
  },
  attachments: {
    list: (threadId: string) => invoke('attachments:list', threadId),
    download: (threadId: string, fileId: string, name: string) =>
      invoke('attachments:download', threadId, fileId, name),
    pick: () => invoke('attachments:pick'),
  },
  projects: { list: () => invoke('projects:list') },
  automations: {
    list: () => invoke('automations:list'),
    create: (input: unknown) => invoke('automations:create', input),
  },
  models: { list: () => invoke('models:list') },
  usage: {
    balance: () => invoke('usage:balance'),
    report: (params: unknown) => invoke('usage:report', params),
    series: (params: unknown) => invoke('usage:series', params),
  },
  stream: {
    start: (threadId: string) => invoke('stream:start', threadId),
    stop: (threadId: string) => invoke('stream:stop', threadId),
    onEvent: (callback: (payload: { threadId: string; event: unknown }) => void) => {
      const listener = (_event: unknown, payload: { threadId: string; event: unknown }) => callback(payload)
      ipcRenderer.on('stream:event', listener)
      return () => ipcRenderer.removeListener('stream:event', listener)
    },
  },
  addons: {
    registry: () => invoke('addons:registry'),
    installed: () => invoke('addons:installed'),
    install: (slug: string) => invoke('addons:install', slug),
    uninstall: (slug: string) => invoke('addons:uninstall', slug),
    toggle: (slug: string, enabled: boolean) => invoke('addons:toggle', slug, enabled),
    ui: () => invoke('addons:ui'),
  },
  updates: {
    status: () => invoke('update:status'),
    check: () => invoke('update:check'),
    install: () => invoke('update:install'),
    onStatus: (callback: (status: unknown) => void) => {
      const listener = (_event: unknown, status: unknown) => callback(status)
      ipcRenderer.on('update:status', listener)
      return () => ipcRenderer.removeListener('update:status', listener)
    },
  },
  app: {
    openExternal: (url: string) => invoke('app:open-external', url),
    showInFolder: (path: string) => invoke('app:show-item', path),
    saveFile: (name: string, content: string) => invoke('app:save-file', name, content),
    info: () => invoke('app:info'),
    onCommand: (callback: (command: string) => void) => {
      const listener = (_event: unknown, command: string) => callback(command)
      ipcRenderer.on('app:command', listener)
      return () => ipcRenderer.removeListener('app:command', listener)
    },
    onOpenThread: (callback: (threadId: string) => void) => {
      const listener = (_event: unknown, threadId: string) => callback(threadId)
      ipcRenderer.on('notify:open-thread', listener)
      return () => ipcRenderer.removeListener('notify:open-thread', listener)
    },
  },
})
