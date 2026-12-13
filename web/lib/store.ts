'use client'

import { create } from 'zustand'
import { api, ApiError } from './api'
import { applyEvent, emptyFeed, type ThreadFeed } from './feed'
import type { AddonManifest } from './addons'
import {
  DEFAULT_SETTINGS,
  creditsToDollars,
  type Automation,
  type EnvVar,
  type Folder,
  type Issue,
  type IssueState,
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

export type View =
  | 'home'
  | 'builds'
  | 'new'
  | 'projects'
  | 'issues'
  | 'captains'
  | 'reviews'
  | 'models'
  | 'docks'
  | 'automations'
  | 'addons'
  | 'armor'
  | 'appearance'
  | 'settings'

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
  localMode: boolean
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
  captains: any[]
  crew: Record<string, any[]>
  issueTimeline: any[]
  reviewRound: any | null
  reviewError: string | null
  issueDetail: any | null
  issueComments: any[]
  folders: Folder[]
  issues: Issue[]
  issueStates: IssueState[]
  envVars: Record<string, EnvVar[]>
  activeFolderId: string | null
  registry: AddonManifest[]
  installed: string[]
  inspectorOpen: boolean
  sending: boolean
  alerted: Record<string, number>
  toasts: Toast[]

  boot: () => Promise<void>
  login: (key: string, baseUrl: string) => Promise<boolean>
  enterLocalMode: () => Promise<void>
  exitLocalMode: () => Promise<void>
  logout: () => Promise<void>
  refreshThreads: (silent?: boolean) => Promise<void>
  openThread: (threadId: string) => Promise<void>
  closeThread: () => void
  send: (text: string, delivery: Delivery, modelId?: string | null, files?: Array<{ fileId: string; name: string }>) => Promise<void>
  interrupt: () => Promise<void>
  stopThread: () => Promise<void>
  renameThread: (threadId: string, title: string) => Promise<void>
  regenerateTitle: (threadId: string) => Promise<void>
  markUnread: (threadId: string) => Promise<void>
  unarchiveThread: (threadId: string) => Promise<void>
  createBuild: (input: BuildInput) => Promise<string | null>
  quickStart: (text: string) => Promise<string | null>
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
  loadCaptains: () => Promise<void>
  createCaptain: (input: { name: string; brief?: string; projectId?: string }) => Promise<boolean>
  startReview: (input: { repo: string; prNumber: number; effort?: string; tier?: string }) => Promise<void>
  triageFinding: (findingId: string, status: 'resolved' | 'irrelevant') => Promise<void>
  loadCrew: (captainId: string) => Promise<void>
  removeCrew: (captainId: string, threadId: string) => Promise<void>
  saveEnvVars: (projectId: string, variables: Array<{ name: string; value: string; description?: string }>) => Promise<void>
  pollRound: (requestId: string) => Promise<void>
  openIssue: (code: string) => Promise<void>
  clearIssue: () => void
  addIssueComment: (code: string, body: string) => Promise<void>
  updateIssueState: (code: string, stateId: string) => Promise<void>
  toggleSubscription: (threadId: string, subscribed: boolean) => Promise<void>
  loadFolders: () => Promise<void>
  selectFolder: (folderId: string | null) => void
  fileThread: (folderId: string, threadId: string) => Promise<void>
  loadIssues: () => Promise<void>
  createIssue: (input: { projectId: string; title: string; description?: string; priority?: string }) => Promise<boolean>
  loadEnvVars: (projectId: string) => Promise<void>
  editMessage: (messageId: string, text: string) => Promise<void>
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
  localMode: false,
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
  captains: [],
  crew: {},
  issueTimeline: [],
  reviewRound: null,
  reviewError: null,
  issueDetail: null,
  issueComments: [],
  folders: [],
  issues: [],
  issueStates: [],
  envVars: {},
  activeFolderId: null,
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
    set({ settings, installed: loadInstalled(), inspectorOpen: false })

    const { isLocal } = await import('./local')
    if (isLocal()) {
      set({ localMode: true, ready: true, session: { authenticated: true, hint: 'local', baseUrl: 'local' } })
      await Promise.all([
        get().refreshThreads(true),
        get().refreshUsage(),
        get().loadModels(),
        get().loadProjects(),
        get().loadAutomations(),
        get().loadFolders(),
        get().loadIssues(),
        get().loadCaptains(),
        get().loadRegistry(),
      ])
      return
    }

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
          get().loadFolders(),
          get().loadIssues(),
          get().loadCaptains(),
          get().loadRegistry(),
        ])
      }
    } catch {
      set({ ready: true })
    }
  },

  enterLocalMode: async () => {
    const { setLocal } = await import('./local')
    setLocal(true)
    set({ localMode: true, session: { authenticated: true, hint: 'local', baseUrl: 'local' } })
    await Promise.all([
      get().refreshThreads(true),
      get().refreshUsage(),
      get().loadModels(),
      get().loadProjects(),
      get().loadAutomations(),
      get().loadFolders(),
      get().loadIssues(),
      get().loadCaptains(),
    ])
    get().toast('good', 'Local mode', 'Everything stays in this browser. No API key needed.')
  },

  exitLocalMode: async () => {
    const { setLocal } = await import('./local')
    setLocal(false)
    set({ localMode: false, session: { authenticated: false, hint: null, baseUrl: '' }, threads: [], feeds: {}, activeThreadId: null })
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
      const first = get().threads.length === 0 && !get().threadsLoading
      set({ threads: page.items, threadsLoading: false })
      const threshold = get().settings.costAlertThreshold
      for (const thread of page.items) {
        const dollars = creditsToDollars(thread.usage?.totalCredits ?? 0)
        if (threshold > 0 && dollars >= threshold && !(thread.id in get().alerted)) {
          set((state) => ({ alerted: { ...state.alerted, [thread.id]: dollars } }))
          if (!first) {
            get().toast('warn', 'Thread passed your cost threshold', `"${thread.title ?? thread.id}" hit $${dollars.toFixed(2)}.`)
          }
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
          const raw = (message as MessageEvent<string>).data
          if (!raw) return
          let payload: Record<string, unknown>
          try {
            payload = JSON.parse(raw) as Record<string, unknown>
          } catch {
            return
          }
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

  quickStart: async (text) => {
    const body = text.trim()
    if (!body) return null
    const title = body.split(/\s+/).slice(0, 8).join(' ').replace(/[.,;:]$/, '').slice(0, 64)
    try {
      const thread = await api.threads.create({
        title,
        message: body,
        modelId: get().settings.defaultModelId,
        machineSize: get().settings.defaultMachineSize,
        projectId: null,
      })
      set((state) => ({ threads: [thread, ...state.threads] }))
      void get().openThread(thread.id)
      return thread.id
    } catch (error) {
      const described = describe(error)
      get().toast('bad', described.title, described.body)
      return null
    }
  },

  send: async (text, delivery, modelId, files) => {
    const threadId = get().activeThreadId
    if (!threadId || (!text.trim() && !files?.length)) return
    const optimistic: Message = {
      id: `local_${Date.now().toString(36)}`,
      source: 'user',
      text,
      createdAt: new Date().toISOString(),
      pending: true,
    }
    set((state) => ({
      sending: true,
      feeds: {
        ...state.feeds,
        [threadId]: {
          ...(state.feeds[threadId] ?? emptyFeed()),
          items: [...(state.feeds[threadId]?.items ?? []), optimistic],
        },
      },
    }))
    try {
      const result = await api.threads.send(threadId, text, delivery, modelId ?? null, null, files)
      const page = await api.threads.messages(threadId, { limit: 100 })
      set((state) => ({
        sending: false,
        feeds: { ...state.feeds, [threadId]: { ...(state.feeds[threadId] ?? emptyFeed()), items: page.items } },
      }))
      if (result && (result as { queued?: boolean }).queued) {
        get().toast('warn', 'Queued offline', 'The outbox sends this as soon as the connection returns.')
      }
      void get().refreshThreads(true)
    } catch (error) {
      set((state) => ({
        sending: false,
        feeds: {
          ...state.feeds,
          [threadId]: {
            ...(state.feeds[threadId] ?? emptyFeed()),
            items: (state.feeds[threadId]?.items ?? []).filter((item) => item.id !== optimistic.id),
          },
        },
      }))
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
    const previous = get().threads.find((item) => item.id === threadId)?.title ?? null
    set((state) => ({
      threads: state.threads.map((item) => (item.id === threadId ? { ...item, title } : item)),
    }))
    try {
      const thread = await api.threads.rename(threadId, title)
      set((state) => ({ threads: state.threads.map((item) => (item.id === thread.id ? thread : item)) }))
    } catch (error) {
      set((state) => ({
        threads: state.threads.map((item) => (item.id === threadId ? { ...item, title: previous } : item)),
      }))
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

  loadCaptains: async () => {
    try {
      const result = await api.captains.list()
      set({ captains: result.items })
    } catch {
      /* captains can be scoped out */
    }
  },

  createCaptain: async (input) => {
    try {
      const captain = await api.captains.create(input)
      set((state) => ({ captains: [captain, ...state.captains] }))
      get().toast('good', 'Captain created', captain.title ?? 'Your Captain is ready.')
      return true
    } catch (error) {
      const described = describe(error)
      get().toast('bad', described.title, described.body)
      return false
    }
  },

  startReview: async (input) => {
    set({ reviewError: null, reviewRound: { status: 'pending', repo: input.repo, prNumber: input.prNumber } })
    try {
      const started = await api.reviews.start(input)
      await get().pollRound(started.requestId)
      for (let attempt = 0; attempt < 40; attempt += 1) {
        const round = get().reviewRound
        if (!round || round.status === 'completed' || round.status === 'failed') break
        await new Promise((resolve) => setTimeout(resolve, 2500))
        await get().pollRound(started.requestId)
      }
    } catch (error) {
      const described = describe(error)
      set({ reviewError: described.body ?? described.title, reviewRound: null })
    }
  },

  triageFinding: async (findingId, status) => {
    const round = get().reviewRound
    if (!round?.repo || !round?.prNumber) return
    const repo = round.repo
    const prNumber = round.prNumber
    set((state) => ({
      reviewRound: {
        ...state.reviewRound,
        findings: (state.reviewRound?.findings ?? []).map((finding: any) =>
          finding.id === findingId ? { ...finding, status } : finding,
        ),
      },
    }))
    try {
      await api.reviewsMore.setFindingStatus(repo, prNumber, [{ findingId, status }])
    } catch (error) {
      const described = describe(error)
      get().toast('bad', described.title, described.body)
    }
  },

  loadCrew: async (captainId) => {
    try {
      const result = await api.captains.crew(captainId)
      set((state) => ({ crew: { ...state.crew, [captainId]: result.items } }))
    } catch {
      /* crew can be empty */
    }
  },

  removeCrew: async (captainId, threadId) => {
    try {
      await api.captains.removeCrew(captainId, threadId)
      set((state) => ({
        crew: { ...state.crew, [captainId]: (state.crew[captainId] ?? []).filter((item: any) => item.id !== threadId) },
      }))
      get().toast('info', 'Removed from crew')
    } catch (error) {
      const described = describe(error)
      get().toast('bad', described.title, described.body)
    }
  },

  saveEnvVars: async (projectId, variables) => {
    try {
      await api.projects.setEnvVars(projectId, variables)
      const result = await api.projects.envVars(projectId)
      set((state) => ({ envVars: { ...state.envVars, [projectId]: result.items } }))
      get().toast('good', 'Environment saved', 'Values are write-only: Capy returns names only.')
    } catch (error) {
      const described = describe(error)
      get().toast('bad', described.title, described.body)
    }
  },

  pollRound: async (requestId) => {
    try {
      const round = await api.reviews.round(requestId)
      set({ reviewRound: round.round ?? round })
    } catch {
      /* keep the last good round */
    }
  },

  clearIssue: () => set({ issueDetail: null, issueComments: [] }),

  openIssue: async (code) => {
    set({ issueDetail: { code, loading: true }, issueComments: [] })
    try {
      const [issue, comments, timeline] = await Promise.all([
        api.issuesDetail.get(code),
        api.issuesDetail.comments(code),
        api.issuesDetail.timeline(code).catch(() => ({ items: [] })),
      ])
      set({ issueDetail: issue.issue ?? issue, issueComments: comments.items, issueTimeline: timeline.items })
    } catch (error) {
      const described = describe(error)
      get().toast('bad', described.title, described.body)
      set({ issueDetail: null })
    }
  },

  addIssueComment: async (code, body) => {
    try {
      await api.issuesDetail.comment(code, body)
      const comments = await api.issuesDetail.comments(code)
      set({ issueComments: comments.items })
    } catch (error) {
      const described = describe(error)
      get().toast('bad', described.title, described.body)
    }
  },

  updateIssueState: async (code, stateId) => {
    const previous = get().issueDetail
    const nextState = get().issueStates.find((entry) => entry.id === stateId)
    if (previous) {
      set({
        issueDetail: {
          ...previous,
          state: { id: stateId, name: nextState?.name ?? previous.state?.name, type: nextState?.type ?? previous.state?.type },
        },
      })
    }
    try {
      const updated = await api.issuesDetail.update(code, { stateId })
      set({ issueDetail: updated.issue ?? updated })
      await get().loadIssues()
    } catch (error) {
      set({ issueDetail: previous })
      const described = describe(error)
      get().toast('bad', described.title, described.body)
    }
  },

  toggleSubscription: async (threadId, subscribed) => {
    try {
      if (subscribed) await api.threadExtras.unsubscribe(threadId)
      else await api.threadExtras.subscribe(threadId)
      get().toast('info', subscribed ? 'Unsubscribed' : 'Subscribed', 'Notifications for this thread updated.')
    } catch (error) {
      const described = describe(error)
      get().toast('bad', described.title, described.body)
    }
  },

  loadFolders: async () => {
    try {
      const result = await api.folders.list()
      set({ folders: result.items })
    } catch {
      /* folders are optional */
    }
  },

  selectFolder: (folderId) => set({ activeFolderId: folderId }),

  fileThread: async (folderId, threadId) => {
    try {
      await api.folders.file(folderId, [threadId])
      get().toast('good', 'Filed', 'Thread moved into the folder.')
    } catch (error) {
      const described = describe(error)
      get().toast('bad', described.title, described.body)
    }
  },

  loadIssues: async () => {
    try {
      const [issues, states] = await Promise.all([api.issues.list(), api.issues.states().catch(() => ({ items: [] }))])
      set({ issues: issues.items, issueStates: states.items })
    } catch {
      /* issues can be scoped out */
    }
  },

  createIssue: async (input) => {
    try {
      const issue = await api.issues.create(input)
      set((state) => ({ issues: [issue, ...state.issues] }))
      get().toast('good', 'Issue created', issue.code)
      return true
    } catch (error) {
      const described = describe(error)
      get().toast('bad', described.title, described.body)
      return false
    }
  },

  loadEnvVars: async (projectId) => {
    try {
      const result = await api.projects.envVars(projectId)
      set((state) => ({ envVars: { ...state.envVars, [projectId]: result.items } }))
    } catch {
      /* optional */
    }
  },

  editMessage: async (messageId, text) => {
    const threadId = get().activeThreadId
    if (!threadId || !text.trim()) return
    try {
      await api.threads.send(threadId, text.trim(), 'interrupt', null, messageId)
      const page = await api.threads.messages(threadId, { limit: 100 })
      set((state) => ({
        feeds: { ...state.feeds, [threadId]: { ...(state.feeds[threadId] ?? emptyFeed()), items: page.items } },
      }))
      get().toast('info', 'Message revised', 'The thread reset to that message and answered on the new branch.')
    } catch (error) {
      const described = describe(error)
      get().toast('bad', described.title, described.body)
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
