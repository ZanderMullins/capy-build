'use client'

import { create } from 'zustand'
import { api, ApiError } from './api'
import { applyEvent, emptyFeed, type ThreadFeed } from './feed'
import type { AddonManifest } from './addons'
import {
  DEFAULT_SETTINGS,
  creditsToDollars,
  type Automation,
  type AutomationTrigger,
  type Delivery,
  type MachineSize,
  type Message,
  type Model,
  type Project,
  type Settings,
  type StreamEvent,
  type Subagent,
  type Thread,
  type ThreadAttachment,
  type UsageBalance,
  type UsageReport,
  type UsageSeries,
} from './types'
import { applyTheme } from './themes'

export type View = 'builds' | 'new' | 'projects' | 'automations' | 'addons' | 'armor' | 'appearance' | 'settings'

export interface Toast {
  id: number
  kind: 'info' | 'good' | 'warn' | 'bad'
  title: string
  body?: string
}

export interface BuildInput {
  name: string
  idea: string
  recipeId: string
  modelId: string | null
  machineSize: MachineSize
  projectId: string | null
}

interface SessionState {
  authenticated: boolean
  hint: string | null
  baseUrl: string
}

interface State {
  ready: boolean
  session: SessionState
  settings: Settings
  models: Model[]
  threads: Thread[]
  threadsLoading: boolean
  feeds: Record<string, ThreadFeed>
  activeThreadId: string | null
  balance: UsageBalance | null
  series: UsageSeries | null
  report: UsageReport | null
  usageError: string | null
  projects: Project[]
  automations: Automation[]
  subagents: Record<string, Subagent[]>
  attachments: Record<string, ThreadAttachment[]>
  registry: AddonManifest[]
  installed: string[]
  inspectorOpen: boolean
  sending: boolean
  alerted: Record<string, number>
  toasts: Toast[]

  boot: () => Promise<void>
  login: (key: string, baseUrl: string) => Promise<boolean>
  logout: () => Promise<void>
  refreshThreads: (silent?: boolean) => Promise<void>
  openThread: (threadId: string) => Promise<void>
  closeThread: () => void
  send: (text: string, delivery: Delivery, modelId?: string | null) => Promise<void>
  interrupt: () => Promise<void>
  stopThread: () => Promise<void>
  renameThread: (threadId: string, title: string) => Promise<void>
  regenerateTitle: (threadId: string) => Promise<void>
  markUnread: (threadId: string) => Promise<void>
  unarchiveThread: (threadId: string) => Promise<void>
  createBuild: (input: BuildInput) => Promise<string | null>
  loadModels: () => Promise<void>
  refreshUsage: () => Promise<void>
  loadProjects: () => Promise<void>
  loadAutomations: () => Promise<void>
  createAutomation: (input: {
    projectId: string
    name: string
    description?: string
    prompt: string
    triggers: AutomationTrigger[]
  }) => Promise<boolean>
  loadSubagents: (threadId: string) => Promise<void>
  loadAttachments: (threadId: string) => Promise<void>
  loadRegistry: () => Promise<void>
  installAddon: (name: string) => void
  toggleInspector: (open?: boolean) => void
  updateSettings: (patch: Partial<Settings>) => void
  setTheme: (themeId: string) => void
  setAccent: (accentId: string) => void
  togglePin: (threadId: string) => Promise<void>
  setFilter: (filter: Settings['sidebarFilter']) => void
  toast: (kind: Toast['kind'], title: string, body?: string) => void
  dismissToast: (id: number) => void
  handleStream: (threadId: string, event: StreamEvent) => void
}

const SETTINGS_KEY = 'capy-build:settings'
const ADDONS_KEY = 'capy-build:addons'

let toastSeq = 0
const NO_SUBAGENTS: never[] = []
const NO_FILES: never[] = []

function loadSettings(): Settings {
  if (typeof window === 'undefined') return DEFAULT_SETTINGS
  try {
    const raw = window.localStorage.getItem(SETTINGS_KEY)
    return raw ? { ...DEFAULT_SETTINGS, ...(JSON.parse(raw) as Partial<Settings>) } : DEFAULT_SETTINGS
  } catch {
    return DEFAULT_SETTINGS
  }
}

function loadInstalled(): string[] {
  if (typeof window === 'undefined') return []
  try {
    return JSON.parse(window.localStorage.getItem(ADDONS_KEY) ?? '[]') as string[]
  } catch {
    return []
  }
}

function describe(error: unknown): { title: string; body?: string } {
  if (error instanceof ApiError) return { title: error.tag.replace(/^capy\//, ''), body: error.message }
  return { title: 'Something went wrong', body: error instanceof Error ? error.message : String(error) }
}

const streams = new Map<string, { source: EventSource; lastId: string | null }>()
const lastIds = new Map<string, string>()

function closeStream(threadId: string) {
  const entry = streams.get(threadId)
  if (entry) {
    entry.source.close()
    streams.delete(threadId)
  }
}

export const useApp = create<State>()((set, get) => ({
  ready: false,
  session: { authenticated: false, hint: null, baseUrl: '' },
  settings: DEFAULT_SETTINGS,
  models: [],
  threads: [],
  threadsLoading: false,
  feeds: {},
  activeThreadId: null,
  balance: null,
  series: null,
  report: null,
  usageError: null,
  projects: [],
  automations: [],
  subagents: {},
  attachments: {},
  registry: [],
  installed: [],
  inspectorOpen: true,
  sending: false,
  alerted: {},
  toasts: [],

  boot: async () => {
    const settings = loadSettings()
    applyTheme(settings.themeId, settings.accentId)
    document.documentElement.dataset.density = settings.density
    set({ settings, installed: loadInstalled() })

    try {
      const session = (await fetch('/api/session').then((response) => response.json())) as SessionState
      set({ session, ready: true })
      if (session.authenticated) {
        await Promise.all([
          get().refreshThreads(true),
          get().refreshUsage(),
          get().loadModels(),
          get().loadProjects(),
          get().loadAutomations(),
          get().loadRegistry(),
        ])
      }
    } catch {
      set({ ready: true })
    }
  },

  login: async (key, baseUrl) => {
    try {
      const response = await fetch('/api/session', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ apiKey: key, baseUrl }),
      })
      const body = (await response.json()) as { error?: string; authenticated?: boolean; hint?: string; baseUrl?: string }
      if (!response.ok || !body.authenticated) {
        get().toast('bad', 'Sign-in failed', body.error ?? 'The key was rejected.')
        return false
      }
      set({ session: { authenticated: true, hint: body.hint ?? null, baseUrl: body.baseUrl ?? '' } })
      await Promise.all([
        get().refreshThreads(true),
        get().refreshUsage(),
        get().loadModels(),
        get().loadProjects(),
        get().loadAutomations(),
        get().loadRegistry(),
      ])
      get().toast('good', 'Signed in', 'Your key is encrypted in an httpOnly cookie.')
      return true
    } catch (error) {
      const described = describe(error)
      get().toast('bad', described.title, described.body)
      return false
    }
  },

  logout: async () => {
    await fetch('/api/session', { method: 'DELETE' })
    for (const id of streams.keys()) closeStream(id)
    set({ session: { authenticated: false, hint: null, baseUrl: '' }, threads: [], feeds: {}, activeThreadId: null })
  },

  refreshThreads: async (silent = false) => {
    if (!silent) set({ threadsLoading: true })
    try {
      const page = await api.threads.list({ limit: 60 })
      set({ threads: page.items, threadsLoading: false })
      const threshold = get().settings.costAlertThreshold
      for (const thread of page.items) {
        const dollars = creditsToDollars(thread.usage?.totalCredits ?? 0)
        if (threshold > 0 && dollars >= threshold && !(thread.id in get().alerted)) {
          set((state) => ({ alerted: { ...state.alerted, [thread.id]: dollars } }))
          get().toast('warn', 'Thread passed your cost threshold', `"${thread.title ?? thread.id}" hit $${dollars.toFixed(2)}.`)
        }
      }
    } catch (error) {
      if (!silent) {
        const described = describe(error)
        get().toast('bad', described.title, described.body)
      }
      set({ threadsLoading: false })
    }
  },

  openThread: async (threadId) => {
    const previous = get().activeThreadId
    if (previous && previous !== threadId) closeStream(previous)
    set((state) => ({
      activeThreadId: threadId,
      feeds: {
        ...state.feeds,
        [threadId]: { ...(state.feeds[threadId] ?? emptyFeed()), loading: true, error: null },
      },
    }))

    try {
      const thread = await api.threads.get(threadId)
      const page = await api.threads.messages(threadId, { limit: 100 })
      set((state) => ({
        threads: state.threads.some((item) => item.id === thread.id)
          ? state.threads.map((item) => (item.id === thread.id ? thread : item))
          : [thread, ...state.threads],
        feeds: {
          ...state.feeds,
          [threadId]: {
            ...(state.feeds[threadId] ?? emptyFeed()),
            items: page.items,
            status: thread.status,
            loading: false,
          },
        },
      }))
      void get().loadSubagents(threadId)
      void get().loadAttachments(threadId)

      closeStream(threadId)
      const after = lastIds.get(threadId)
      const source = new EventSource(`/api/stream/${threadId}${after ? `?after=${encodeURIComponent(after)}` : ''}`)
      streams.set(threadId, { source, lastId: after ?? null })
      const events = ['status', 'transcript', 'run', 'turn', 'assistant', 'tool_call', 'done', 'error', 'heartbeat'] as const
      for (const name of events) {
        source.addEventListener(name, (message) => {
          const payload = JSON.parse((message as MessageEvent<string>).data) as Record<string, unknown>
          if (message.lastEventId) {
            lastIds.set(threadId, message.lastEventId)
            const entry = streams.get(threadId)
            if (entry) entry.lastId = message.lastEventId
          }
          get().handleStream(threadId, toEvent(name, payload))
        })
      }
      source.addEventListener('open', () => get().handleStream(threadId, { type: 'connection', state: 'open' }))
      source.addEventListener('error', () => {
        const feed = get().feeds[threadId]
        if (feed?.connection !== 'closed') {
          get().handleStream(threadId, { type: 'connection', state: 'retrying' })
        }
      })
    } catch (error) {
      const described = describe(error)
      set((state) => ({
        feeds: {
          ...state.feeds,
          [threadId]: { ...(state.feeds[threadId] ?? emptyFeed()), loading: false, error: described.body ?? described.title },
        },
      }))
    }
  },

  closeThread: () => {
    const active = get().activeThreadId
    if (active) closeStream(active)
    set({ activeThreadId: null })
  },

  send: async (text, delivery, modelId) => {
    const threadId = get().activeThreadId
    if (!threadId || !text.trim()) return
    set({ sending: true })
    try {
      await api.threads.send(threadId, text, delivery, modelId ?? null)
      const page = await api.threads.messages(threadId, { limit: 100 })
      set((state) => ({
        sending: false,
        feeds: { ...state.feeds, [threadId]: { ...(state.feeds[threadId] ?? emptyFeed()), items: page.items } },
      }))
    } catch (error) {
      set({ sending: false })
      const described = describe(error)
      get().toast('bad', described.title, described.body)
    }
  },

  interrupt: async () => {
    const threadId = get().activeThreadId
    if (!threadId) return
    try {
      await api.threads.interrupt(threadId)
      get().toast('info', 'Interrupt sent', 'Your next message becomes the input.')
    } catch (error) {
      const described = describe(error)
      get().toast('bad', described.title, described.body)
    }
  },

  stopThread: async () => {
    const threadId = get().activeThreadId
    if (!threadId) return
    try {
      await api.threads.archive(threadId)
      closeStream(threadId)
      await get().refreshThreads(true)
      get().toast('info', 'Thread stopped', 'The thread is archived.')
    } catch (error) {
      const described = describe(error)
      get().toast('bad', described.title, described.body)
    }
  },

  renameThread: async (threadId, title) => {
    try {
      const thread = await api.threads.rename(threadId, title)
      set((state) => ({ threads: state.threads.map((item) => (item.id === thread.id ? thread : item)) }))
    } catch (error) {
      const described = describe(error)
      get().toast('bad', described.title, described.body)
    }
  },

  regenerateTitle: async (threadId) => {
    try {
      const thread = await api.threads.regenerateTitle(threadId)
      set((state) => ({ threads: state.threads.map((item) => (item.id === thread.id ? thread : item)) }))
    } catch (error) {
      const described = describe(error)
      get().toast('bad', described.title, described.body)
    }
  },

  markUnread: async (threadId) => {
    try {
      const thread = await api.threads.unread(threadId)
      set((state) => ({ threads: state.threads.map((item) => (item.id === thread.id ? thread : item)) }))
      get().toast('info', 'Marked unread')
    } catch (error) {
      const described = describe(error)
      get().toast('bad', described.title, described.body)
    }
  },

  unarchiveThread: async (threadId) => {
    try {
      await api.threads.unarchive(threadId)
      await get().refreshThreads(true)
      await get().openThread(threadId)
    } catch (error) {
      const described = describe(error)
      get().toast('bad', described.title, described.body)
    }
  },

  createBuild: async (input) => {
    const { RECIPES } = await import('./templates')
    const recipe = RECIPES.find((entry) => entry.id === input.recipeId) ?? RECIPES[0]
    try {
      const thread = await api.threads.create({
        title: input.name,
        message: recipe.prompt(input.idea, input.name),
        modelId: input.modelId,
        machineSize: input.machineSize,
        projectId: input.projectId,
      })
      set((state) => ({ threads: [thread, ...state.threads] }))
      await get().openThread(thread.id)
      return thread.id
    } catch (error) {
      const described = describe(error)
      get().toast('bad', described.title, described.body)
      return null
    }
  },

  loadModels: async () => {
    try {
      const list = await api.models.list()
      set({ models: list.items })
      if (!get().settings.defaultModelId && list.default?.modelId) {
        get().updateSettings({ defaultModelId: list.default.modelId })
      }
    } catch {
      /* optional */
    }
  },

  refreshUsage: async () => {
    try {
      const [balance, series] = await Promise.all([
        api.usage.balance(),
        api.usage.series({ granularity: 'day', groupBy: 'thread' }),
      ])
      const report = await api.usage.report(series.from.slice(0, 10), series.to.slice(0, 10)).catch(() => null)
      set({ balance, series, report, usageError: null })
    } catch (error) {
      const described = describe(error)
      set({ usageError: described.body ?? described.title })
    }
  },

  loadProjects: async () => {
    try {
      const result = await api.projects.list()
      set({ projects: result.items })
    } catch {
      /* optional */
    }
  },

  loadAutomations: async () => {
    try {
      const result = await api.automations.list()
      set({ automations: result.items })
    } catch {
      /* optional */
    }
  },

  createAutomation: async (input) => {
    try {
      const automation = await api.automations.create(input)
      set((state) => ({ automations: [automation, ...state.automations] }))
      get().toast('good', 'Automation created', `"${automation.name}" is scheduled.`)
      return true
    } catch (error) {
      const described = describe(error)
      get().toast('bad', described.title, described.body)
      return false
    }
  },

  loadSubagents: async (threadId) => {
    try {
      const page = await api.subagents.list(threadId)
      set((state) => ({ subagents: { ...state.subagents, [threadId]: page.items } }))
    } catch {
      /* none */
    }
  },

  loadAttachments: async (threadId) => {
    try {
      const page = await api.attachments.list(threadId)
      set((state) => ({ attachments: { ...state.attachments, [threadId]: page.items } }))
    } catch {
      /* none */
    }
  },

  loadRegistry: async () => {
    try {
      const index = (await fetch('/registry/index.json').then((response) => response.json())) as Array<{
        slug: string
        manifest: AddonManifest
      }>
      set({ registry: index.map((entry) => entry.manifest) })
    } catch {
      /* registry missing */
    }
  },

  installAddon: (name) => {
    const installed = get().installed.includes(name)
      ? get().installed.filter((entry) => entry !== name)
      : [...get().installed, name]
    window.localStorage.setItem(ADDONS_KEY, JSON.stringify(installed))
    set({ installed })
    get().toast('good', installed.includes(name) ? 'Add-on installed' : 'Add-on removed', name)
  },

  toggleInspector: (open) => set((state) => ({ inspectorOpen: open ?? !state.inspectorOpen })),

  updateSettings: (patch) => {
    const next = { ...get().settings, ...patch }
    window.localStorage.setItem(SETTINGS_KEY, JSON.stringify(next))
    set({ settings: next })
    if (patch.density) document.documentElement.dataset.density = next.density
  },

  setTheme: (themeId) => {
    get().updateSettings({ themeId })
    applyTheme(themeId, get().settings.accentId)
  },

  setAccent: (accentId) => {
    get().updateSettings({ accentId })
    applyTheme(get().settings.themeId, accentId)
  },

  togglePin: async (threadId) => {
    const pinned = get().settings.pinnedThreadIds
    const next = pinned.includes(threadId) ? pinned.filter((id) => id !== threadId) : [...pinned, threadId]
    get().updateSettings({ pinnedThreadIds: next })
    await api.threads.pin(next).catch(() => undefined)
  },

  setFilter: (filter) => get().updateSettings({ sidebarFilter: filter }),

  toast: (kind, title, body) => {
    const id = (toastSeq += 1)
    set((state) => ({ toasts: [...state.toasts, { id, kind, title, body }] }))
    setTimeout(() => get().dismissToast(id), kind === 'bad' ? 9000 : 5000)
  },

  dismissToast: (id) => set((state) => ({ toasts: state.toasts.filter((toast) => toast.id !== id) })),

  handleStream: (threadId, event) => {
    set((state) => ({
      feeds: {
        ...state.feeds,
        [threadId]: applyEvent(state.feeds[threadId] ?? emptyFeed(), event),
      },
    }))
    if (event.type === 'status') {
      set((state) => ({
        threads: state.threads.map((thread) => (thread.id === threadId ? { ...thread, status: event.status } : thread)),
      }))
    }
    if (event.type === 'run' && event.phase === 'end') {
      void api.threads.get(threadId).then((thread) =>
        set((state) => ({ threads: state.threads.map((item) => (item.id === thread.id ? thread : item)) })),
      ).catch(() => undefined)
      void get().loadSubagents(threadId)
    }
  },
}))

function toEvent(name: string, payload: Record<string, unknown>): StreamEvent {
  switch (name) {
    case 'status':
      return { type: 'status', threadId: String(payload.threadId ?? ''), status: payload.status as never }
    case 'transcript':
      return { type: 'transcript', message: payload as unknown as Message }
    case 'run':
      return { type: 'run', phase: payload.phase === 'end' ? 'end' : 'start' }
    case 'turn':
      return payload.phase === 'end'
        ? { type: 'turn', phase: 'end', outcome: (payload.outcome as never) ?? 'settled' }
        : { type: 'turn', phase: 'start' }
    case 'assistant':
      return { type: 'assistant', callId: String(payload.callId ?? ''), text: String(payload.text ?? '') }
    case 'tool_call':
      return { type: 'tool_call', callId: String(payload.callId ?? ''), name: String(payload.name ?? 'tool'), text: String(payload.text ?? '') }
    case 'done':
      return { type: 'done' }
    case 'error':
      return { type: 'error', code: String(payload.code ?? 'internal'), message: String(payload.message ?? 'Stream error') }
    default:
      return { type: 'heartbeat' }
  }
}

export const selectors = {
  subagents: (threadId: string) => (state: State) => state.subagents[threadId] ?? NO_SUBAGENTS,
  attachments: (threadId: string) => (state: State) => state.attachments[threadId] ?? NO_FILES,
}
