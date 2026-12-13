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
    send: (threadId: string, text: string, delivery: string, modelId?: string | null) =>
      invoke('threads:send', threadId, text, delivery, modelId),
    interrupt: (threadId: string) => invoke('threads:interrupt', threadId),
    archive: (threadId: string) => invoke('threads:archive', threadId),
    rename: (threadId: string, title: string) => invoke('threads:rename', threadId, title),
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
  app: {
    openExternal: (url: string) => invoke('app:open-external', url),
    info: () => invoke('app:info'),
    onCommand: (callback: (command: string) => void) => {
      const listener = (_event: unknown, command: string) => callback(command)
      ipcRenderer.on('app:command', listener)
      return () => ipcRenderer.removeListener('app:command', listener)
    },
  },
})
