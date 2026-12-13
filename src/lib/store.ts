import { create } from 'zustand'
import type { AddonManifest, InstalledAddon, RegistryEntry } from '@shared/addon'
import {
  DEFAULT_SETTINGS,
  type AuthState,
  type Automation,
  type AutomationInput,
  type Delivery,
  type Project,
  type Subagent,
  type ThreadAttachment,
  type MachineSize,
  type Message,
  type Model,
  type ModelList,
  type Settings,
  type StreamEvent,
  type Thread,
  type ThreadPage,
  type UsageBalance,
  type UsageReport,
  type UsageSeries,
} from '@shared/types'
import { api, BridgeError, hasBridge } from './bridge'
import { applyEvent, creditsToDollars, emptyFeed, type ThreadFeed } from './feed'
import { RECIPES } from './templates'
import { applyTheme, resolveAccent, resolveThemes, type Theme } from './themes'

export type View =
  | 'threads'
  | 'new'
  | 'projects'
  | 'automations'
  | 'registry'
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
  projectId?: string | null
}

interface AppStore {
  ready: boolean
  noBridge: boolean
  auth: AuthState | null
  settings: Settings
  themes: Theme[]
  models: Model[]
  modelDefault: string | null
  threads: Thread[]
  threadsLoading: boolean
  cursor: string | null
  feeds: Record<string, ThreadFeed>
  activeThreadId: string | null
  balance: UsageBalance | null
  usageError: string | null
  series: UsageSeries | null
  report: UsageReport | null
  registry: RegistryEntry[]
  installed: InstalledAddon[]
  uiAddons: AddonManifest[]
  projects: Project[]
  automations: Automation[]
  subagents: Record<string, Subagent[]>
  attachments: Record<string, ThreadAttachment[]>
  inspectorOpen: boolean
  view: View
  paletteOpen: boolean
  sending: boolean
  alerted: Record<string, number>
  toasts: Toast[]

  boot: () => Promise<void>
  login: (key: string) => Promise<void>
  logout: () => Promise<void>
  loadModels: () => Promise<void>
  refreshThreads: (silent?: boolean) => Promise<void>
  openThread: (threadId: string) => Promise<void>
  loadOlder: (threadId: string) => Promise<void>
  closeThread: () => void
  createBuild: (input: BuildInput) => Promise<string | null>
  send: (text: string, delivery: Delivery, modelId?: string | null, files?: Array<{ fileId: string; name: string }>) => Promise<void>
  loadProjects: () => Promise<void>
  loadAutomations: () => Promise<void>
  createAutomation: (input: AutomationInput) => Promise<boolean>
  loadSubagents: (threadId: string) => Promise<void>
  loadAttachments: (threadId: string) => Promise<void>
  downloadAttachment: (threadId: string, fileId: string, name: string) => Promise<void>
  pickAttachments: () => Promise<Array<{ fileId: string; name: string }>>
  regenerateTitle: (threadId: string) => Promise<void>
  markUnread: (threadId: string) => Promise<void>
  unarchiveThread: (threadId: string) => Promise<void>
  toggleInspector: (open?: boolean) => void
  interrupt: () => Promise<void>
  stopThread: () => Promise<void>
  renameThread: (threadId: string, title: string) => Promise<void>
  refreshUsage: () => Promise<void>
  refreshAddons: () => Promise<void>
  installAddon: (slug: string) => Promise<void>
  uninstallAddon: (slug: string) => Promise<void>
  toggleAddon: (slug: string, enabled: boolean) => Promise<void>
  updateSettings: (patch: Partial<Settings>) => Promise<void>
  setTheme: (themeId: string) => Promise<void>
  setAccent: (accentId: string) => Promise<void>
  togglePin: (threadId: string) => Promise<void>
  setFilter: (filter: Settings['sidebarFilter']) => Promise<void>
  setView: (view: View) => void
  setPalette: (open: boolean) => void
  toast: (kind: Toast['kind'], title: string, body?: string) => void
  dismissToast: (id: number) => void
  handleStream: (threadId: string, event: StreamEvent) => void
  patchFeed: (threadId: string, patch: (feed: ThreadFeed) => ThreadFeed) => void
}

let toastSeq = 0

function describeError(error: unknown): { title: string; body?: string } {
  if (error instanceof BridgeError) {
    return { title: error.tag.replace(/^capy\//, ''), body: error.message }
  }
  return { title: 'Something went wrong', body: error instanceof Error ? error.message : String(error) }
}

const themeFromAddons = (addons: AddonManifest[]): Theme[] =>
  addons
    .flatMap((addon) => (addon.ui?.theme ? [addon.ui.theme] : []))
    .map((spec) => ({
      id: spec.id,
      label: spec.label,
      base: spec.base ?? 'dark',
      tokens: spec.tokens,
    }))

async function allMessages(threadId: string): Promise<{ items: Message[]; truncated: boolean }> {
  const items: Message[] = []
  let cursor: string | null = null
  for (let page = 0; page < 8; page += 1) {
    const result = await api.threads.messages(threadId, { limit: 100, after: cursor ?? undefined })
    items.push(...result.items)
    cursor = result.cursor
    if (!cursor || result.items.length === 0) return { items, truncated: false }
  }
  return { items, truncated: true }
}

export const useStore = create<AppStore>()((set, get) => ({
  ready: false,
  noBridge: !hasBridge(),
  auth: null,
  settings: DEFAULT_SETTINGS,
  themes: resolveThemes(),
  models: [],
  modelDefault: null,
  threads: [],
  threadsLoading: false,
  cursor: null,
  feeds: {},
  activeThreadId: null,
  balance: null,
  usageError: null,
  series: null,
  report: null,
  registry: [],
  installed: [],
  uiAddons: [],
  projects: [],
  automations: [],
  subagents: {},
  attachments: {},
  inspectorOpen: true,
  view: 'threads',
  paletteOpen: false,
  sending: false,
  alerted: {},
  toasts: [],

  boot: async () => {
    if (!hasBridge()) {
      set({ ready: true, noBridge: true })
      return
    }
    try {
      const [auth, settings] = await Promise.all([api.auth.status(), api.settings.get()])
      const themes = resolveThemes()
      applyTheme(
        themes.find((theme) => theme.id === settings.themeId),
        settings.accentId,
      )
      set({ auth, settings, themes, ready: true })
      api.stream.onEvent(({ threadId, event }) => get().handleStream(threadId, event))
      if (auth.authenticated) {
        await Promise.all([
          get().refreshThreads(true),
          get().refreshUsage(),
          get().refreshAddons(),
          get().loadModels(),
          get().loadProjects(),
          get().loadAutomations(),
        ])
      }
    } catch (error) {
      const described = describeError(error)
      set({ ready: true })
      get().toast('bad', described.title, described.body)
    }
  },

  login: async (key) => {
    try {
      const auth = await api.auth.login(key)
      set({ auth })
      await Promise.all([
        get().refreshThreads(true),
        get().refreshUsage(),
        get().refreshAddons(),
        get().loadModels(),
      ])
      get().toast('good', 'Signed in', 'Your key is stored encrypted on this machine.')
    } catch (error) {
      const described = describeError(error)
      get().toast('bad', described.title, described.body)
    }
  },

  logout: async () => {
    const auth = await api.auth.logout()
    set({ auth, threads: [], feeds: {}, activeThreadId: null, balance: null, series: null })
  },

  loadModels: async () => {
    try {
      const list: ModelList = await api.models.list()
      set({ models: list.items, modelDefault: list.default?.modelId ?? null })
      if (!get().settings.defaultModelId && list.default?.modelId) {
        await get().updateSettings({ defaultModelId: list.default.modelId })
      }
    } catch {
      /* the models endpoint can be scoped out; the build flow falls back to the default */
    }
  },

  refreshThreads: async (silent = false) => {
    if (!silent) set({ threadsLoading: true })
    try {
      const page: ThreadPage = await api.threads.list({ limit: 50 })
      set({ threads: page.items, cursor: page.cursor, threadsLoading: false })
      const threshold = get().settings.costAlertThreshold
      for (const thread of page.items) {
        const dollars = creditsToDollars(thread.usage?.totalCredits ?? 0)
        if (threshold > 0 && dollars >= threshold && !(thread.id in get().alerted)) {
          set((state) => ({ alerted: { ...state.alerted, [thread.id]: dollars } }))
          get().toast(
            'warn',
            'Thread passed your cost threshold',
            `"${thread.title ?? thread.id}" is at $${dollars.toFixed(2)} of $${threshold.toFixed(2)}.`,
          )
        }
      }
    } catch (error) {
      if (!silent) {
        const described = describeError(error)
        get().toast('bad', described.title, described.body)
      }
      set({ threadsLoading: false })
    }
  },

  openThread: async (threadId) => {
    const previous = get().activeThreadId
    if (previous && previous !== threadId) {
      void api.stream.stop(previous).catch(() => undefined)
    }
    set((state) => ({
      activeThreadId: threadId,
      view: 'threads',
      feeds: {
        ...state.feeds,
        [threadId]: { ...(state.feeds[threadId] ?? emptyFeed()), loading: true, error: null },
      },
    }))
    try {
      const [thread, transcript] = await Promise.all([api.threads.get(threadId), allMessages(threadId)])
      set((state) => ({
        threads: state.threads.some((item) => item.id === thread.id)
          ? state.threads.map((item) => (item.id === thread.id ? thread : item))
          : [thread, ...state.threads],
        feeds: {
          ...state.feeds,
          [threadId]: {
            ...(state.feeds[threadId] ?? emptyFeed()),
            items: transcript.items,
            status: thread.status,
            loading: false,
            hasOlder: transcript.truncated,
          },
        },
      }))
      await api.stream.start(threadId)
      void get().loadSubagents(threadId)
      void get().loadAttachments(threadId)
    } catch (error) {
      const described = describeError(error)
      set((state) => ({
        feeds: {
          ...state.feeds,
          [threadId]: { ...(state.feeds[threadId] ?? emptyFeed()), loading: false, error: described.body ?? described.title },
        },
      }))
    }
  },

  loadOlder: async (threadId) => {
    const feed = get().feeds[threadId]
    const oldest = feed?.items[0]?.id
    if (!feed || !oldest) return
    try {
      const page = await api.threads.messages(threadId, { limit: 100, before: oldest })
      set((state) => ({
        feeds: {
          ...state.feeds,
          [threadId]: {
            ...feed,
            items: [...page.items, ...feed.items],
            hasOlder: Boolean(page.beforeCursor),
          },
        },
      }))
    } catch (error) {
      const described = describeError(error)
      get().toast('bad', described.title, described.body)
    }
  },

  closeThread: () => {
    const active = get().activeThreadId
    if (active) void api.stream.stop(active).catch(() => undefined)
    set({ activeThreadId: null })
  },

  createBuild: async (input) => {
    const recipe = RECIPES.find((item) => item.id === input.recipeId) ?? RECIPES[0]
    try {
      const thread = await api.threads.create({
        title: input.name,
        message: recipe.prompt(input.idea, input.name),
        modelId: input.modelId,
        machineSize: input.machineSize,
        projectId: input.projectId ?? null,
      })
      set((state) => ({ threads: [thread, ...state.threads], view: 'threads' }))
      await get().openThread(thread.id)
      return thread.id
    } catch (error) {
      const described = describeError(error)
      get().toast('bad', described.title, described.body)
      return null
    }
  },

  loadProjects: async () => {
    try {
      const result = await api.projects.list()
      set({ projects: result.items })
    } catch {
      /* projects can be scoped out of a key */
    }
  },

  loadAutomations: async () => {
    try {
      const result = await api.automations.list()
      set({ automations: result.items })
    } catch {
      /* automations can be scoped out of a key */
    }
  },

  createAutomation: async (input) => {
    try {
      const automation = await api.automations.create(input)
      set((state) => ({ automations: [automation, ...state.automations] }))
      get().toast('good', 'Automation created', `"${automation.name}" will start builds on its trigger.`)
      return true
    } catch (error) {
      const described = describeError(error)
      get().toast('bad', described.title, described.body)
      return false
    }
  },

  loadSubagents: async (threadId) => {
    try {
      const page = await api.subagents.list(threadId)
      set((state) => ({ subagents: { ...state.subagents, [threadId]: page.items } }))
    } catch {
      /* not every thread spawns subagents */
    }
  },

  loadAttachments: async (threadId) => {
    try {
      const page = await api.attachments.list(threadId)
      set((state) => ({ attachments: { ...state.attachments, [threadId]: page.items } }))
    } catch {
      /* not every thread has files */
    }
  },

  downloadAttachment: async (threadId, fileId, name) => {
    try {
      const { path } = await api.attachments.download(threadId, fileId, name)
      await api.app.showInFolder(path)
      get().toast('good', 'File saved', path)
    } catch (error) {
      const described = describeError(error)
      get().toast('bad', described.title, described.body)
    }
  },

  pickAttachments: async () => {
    try {
      const result = await api.attachments.pick()
      for (const file of result.files) {
        get().toast('info', 'Attached', file.name)
      }
      return result.files
    } catch (error) {
      const described = describeError(error)
      get().toast('bad', described.title, described.body)
      return []
    }
  },

  regenerateTitle: async (threadId) => {
    try {
      const thread = await api.threads.regenerateTitle(threadId)
      set((state) => ({ threads: state.threads.map((item) => (item.id === thread.id ? thread : item)) }))
    } catch (error) {
      const described = describeError(error)
      get().toast('bad', described.title, described.body)
    }
  },

  markUnread: async (threadId) => {
    try {
      const thread = await api.threads.unread(threadId)
      set((state) => ({
        threads: state.threads.map((item) => (item.id === thread.id ? thread : item)),
      }))
    } catch (error) {
      const described = describeError(error)
      get().toast('bad', described.title, described.body)
    }
  },

  unarchiveThread: async (threadId) => {
    try {
      await api.threads.unarchive(threadId)
      if (get().activeThreadId === threadId) {
        void api.stream.start(threadId).catch(() => undefined)
      }
      await get().refreshThreads(true)
    } catch (error) {
      const described = describeError(error)
      get().toast('bad', described.title, described.body)
    }
  },

  toggleInspector: (open) => set((state) => ({ inspectorOpen: open ?? !state.inspectorOpen })),

  send: async (text, delivery, modelId, files) => {
    const threadId = get().activeThreadId
    if (!threadId || !text.trim()) return
    set({ sending: true })
    try {
      await api.threads.send(threadId, text, delivery, modelId ?? null, files)
      const transcript = await allMessages(threadId)
      set((state) => ({
        sending: false,
        feeds: {
          ...state.feeds,
          [threadId]: { ...(state.feeds[threadId] ?? emptyFeed()), items: transcript.items },
        },
      }))
    } catch (error) {
      set({ sending: false })
      const described = describeError(error)
      get().toast('bad', described.title, described.body)
    }
  },

  interrupt: async () => {
    const threadId = get().activeThreadId
    if (!threadId) return
    try {
      await api.threads.interrupt(threadId)
      get().toast('info', 'Interrupt sent', 'The current step is cut; your next message becomes the input.')
    } catch (error) {
      const described = describeError(error)
      get().toast('bad', described.title, described.body)
    }
  },

  stopThread: async () => {
    const threadId = get().activeThreadId
    if (!threadId) return
    try {
      await api.threads.archive(threadId)
      await api.stream.stop(threadId)
      await get().refreshThreads(true)
      get().toast('info', 'Thread stopped', 'The thread is archived; nothing else will run.')
    } catch (error) {
      const described = describeError(error)
      get().toast('bad', described.title, described.body)
    }
  },

  renameThread: async (threadId, title) => {
    try {
      const thread = await api.threads.rename(threadId, title)
      set((state) => ({ threads: state.threads.map((item) => (item.id === threadId ? thread : item)) }))
    } catch (error) {
      const described = describeError(error)
      get().toast('bad', described.title, described.body)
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
      const described = describeError(error)
      set({ usageError: described.body ?? described.title })
    }
  },

  refreshAddons: async () => {
    try {
      const [registry, installed, uiAddons] = await Promise.all([
        api.addons.registry(),
        api.addons.installed(),
        api.addons.ui(),
      ])
      const themes = resolveThemes(themeFromAddons(uiAddons))
      set({ registry, installed, uiAddons, themes })
      applyTheme(
        themes.find((theme) => theme.id === get().settings.themeId),
        get().settings.accentId,
      )
    } catch (error) {
      const described = describeError(error)
      get().toast('bad', described.title, described.body)
    }
  },

  installAddon: async (slug) => {
    try {
      await api.addons.install(slug)
      await get().refreshAddons()
      get().toast('good', 'Add-on installed', `${slug} is active in this client.`)
    } catch (error) {
      const described = describeError(error)
      get().toast('bad', described.title, described.body)
    }
  },

  uninstallAddon: async (slug) => {
    try {
      await api.addons.uninstall(slug)
      await get().refreshAddons()
    } catch (error) {
      const described = describeError(error)
      get().toast('bad', described.title, described.body)
    }
  },

  toggleAddon: async (slug, enabled) => {
    try {
      await api.addons.toggle(slug, enabled)
      await get().refreshAddons()
    } catch (error) {
      const described = describeError(error)
      get().toast('bad', described.title, described.body)
    }
  },

  updateSettings: async (patch) => {
    try {
      const settings = await api.settings.update(patch)
      set({ settings })
      if (patch.themeId) applyTheme(get().themes.find((theme) => theme.id === settings.themeId))
    } catch (error) {
      const described = describeError(error)
      get().toast('bad', described.title, described.body)
    }
  },

  setTheme: async (themeId) => {
    applyTheme(
      get().themes.find((theme) => theme.id === themeId),
      get().settings.accentId,
    )
    await get().updateSettings({ themeId })
  },

  setAccent: async (accentId) => {
    applyTheme(
      get().themes.find((theme) => theme.id === get().settings.themeId),
      resolveAccent(accentId).id,
    )
    await get().updateSettings({ accentId })
  },

  togglePin: async (threadId) => {
    const pinned = get().settings.pinnedThreadIds
    const next = pinned.includes(threadId) ? pinned.filter((id) => id !== threadId) : [...pinned, threadId]
    await get().updateSettings({ pinnedThreadIds: next })
    await api.threads.pin(next).catch(() => undefined)
  },

  setFilter: async (filter) => {
    await get().updateSettings({ sidebarFilter: filter })
  },

  setView: (view) => set({ view }),
  setPalette: (paletteOpen) => set({ paletteOpen }),

  toast: (kind, title, body) => {
    const id = (toastSeq += 1)
    set((state) => ({ toasts: [...state.toasts, { id, kind, title, body }] }))
    setTimeout(() => get().dismissToast(id), kind === 'bad' ? 9000 : 5000)
  },

  dismissToast: (id) => set((state) => ({ toasts: state.toasts.filter((toast) => toast.id !== id) })),

  patchFeed: (threadId, patch) =>
    set((state) => ({
      feeds: { ...state.feeds, [threadId]: patch(state.feeds[threadId] ?? emptyFeed()) },
    })),

  handleStream: (threadId, event) => {
    get().patchFeed(threadId, (feed) => applyEvent(feed, event))
    if (event.type === 'status') {
      set((state) => ({
        threads: state.threads.map((thread) =>
          thread.id === threadId ? { ...thread, status: event.status } : thread,
        ),
      }))
    }
    if (event.type === 'run' && event.phase === 'end') {
      void api.threads.get(threadId).then((thread) =>
        set((state) => ({
          threads: state.threads.map((item) => (item.id === thread.id ? thread : item)),
        })),
      ).catch(() => undefined)
      void get().refreshUsage()
    }
    if (event.type === 'error') {
      get().toast('bad', 'Stream error', event.message)
    }
  },
}))
