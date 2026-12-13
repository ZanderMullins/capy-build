'use client'

/**
 * Local mode: the whole client runs with no server and no API key.
 * A seeded dataset lives in localStorage, and a tiny router answers the same
 * paths the cloud proxy does, so every screen works offline.
 */

const KEY = 'capy-build:local'

export interface LocalThread {
  id: string
  title: string
  status: string
  model: string
  projectId: string | null
  messages: Array<{ id: string; source: 'user' | 'assistant' | 'tool'; text: string; tool?: string; createdAt: string }>
  llmCredits: number
  vmCredits: number
  updatedAt: string
}

export const isLocal = (): boolean =>
  typeof window !== 'undefined' && window.localStorage.getItem(KEY) === '1'

export const setLocal = (on: boolean): void => {
  if (typeof window === 'undefined') return
  if (on) window.localStorage.setItem(KEY, '1')
  else window.localStorage.removeItem(KEY)
  window.dispatchEvent(new CustomEvent('capy:mode'))
}

const now = () => new Date().toISOString()
const iso = (minutesAgo: number) => new Date(Date.now() - minutesAgo * 60_000).toISOString()

function seed(): { threads: LocalThread[] } {
  const existing = typeof window !== 'undefined' ? window.localStorage.getItem('capy-build:local-data') : null
  if (existing) return JSON.parse(existing)

  const data = {
    threads: [
      {
        id: 'local_ledger',
        title: 'Ledger — invoice OCR',
        status: 'idle',
        model: 'claude-sonnet-4-5',
        projectId: 'local_proj_ledger',
        llmCredits: 1840,
        vmCredits: 320,
        updatedAt: iso(12),
        messages: [
          { id: 'l1', source: 'user', text: 'Build invoice OCR: upload a PDF, extract line items, and export CSV.', createdAt: iso(80) },
          {
            id: 'l2',
            source: 'assistant',
            text: '## Plan\n\n1. Scaffold the upload surface.\n2. Parse line items out of the PDF text layer.\n3. Export a **CSV** with a stable column order.\n\nThis is local mode: nothing leaves this machine, and replies are canned.',
            createdAt: iso(79),
          },
          { id: 'l3', source: 'tool', tool: 'bash', text: 'Running `npm create vite@latest ledger -- --template react-ts`', createdAt: iso(78) },
        ],
      } as LocalThread,
      {
        id: 'local_atlas',
        title: 'Atlas — maps for hikers',
        status: 'idle',
        model: 'claude-haiku-4-5',
        projectId: 'local_proj_atlas',
        llmCredits: 420,
        vmCredits: 110,
        updatedAt: iso(120),
        messages: [
          { id: 'a1', source: 'user', text: 'Add elevation profiles to the trail view.', createdAt: iso(130) },
          { id: 'a2', source: 'assistant', text: 'Done — the trail view renders an elevation profile from the GeoJSON track.', createdAt: iso(125) },
        ],
      } as LocalThread,
    ],
  }
  if (typeof window !== 'undefined') window.localStorage.setItem('capy-build:local-data', JSON.stringify(data))
  return data
}

function save(data: { threads: LocalThread[] }) {
  if (typeof window !== 'undefined') window.localStorage.setItem('capy-build:local-data', JSON.stringify(data))
}

const totals = (thread: LocalThread) => ({
  llmCredits: thread.llmCredits,
  imageCredits: 0,
  vmCredits: thread.vmCredits,
  totalCredits: thread.llmCredits + thread.vmCredits,
})

function threadView(thread: LocalThread) {
  return {
    id: thread.id,
    projectId: thread.projectId,
    title: thread.title,
    status: thread.status,
    archived: false,
    lastModelId: thread.model,
    usage: totals(thread),
    createdAt: thread.messages[0]?.createdAt ?? now(),
    updatedAt: thread.updatedAt,
    lastActivityAt: thread.updatedAt,
    hasUnreads: false,
    subscribed: false,
  }
}

const REPLY =
  'Local mode reply — this build mode has no model attached, so here is a deterministic answer.\n\nEverything you do here stays in this browser: threads, messages, and spend are kept in localStorage. Switch to cloud mode in Settings to talk to the real Capy API.'

export async function localFetch(path: string, init: RequestInit = {}): Promise<Response> {
  const url = new URL(path, 'https://local.invalid')
  const route = url.pathname
  const method = (init.method ?? 'GET').toUpperCase()
  const data = seed()
  const json = (body: unknown) => new Response(JSON.stringify(body), { status: 200, headers: { 'Content-Type': 'application/json' } })

  if (route === '/threads') {
    if (method === 'POST') {
      const body = JSON.parse(String(init.body ?? '{}')) as { title?: string; message?: string; model?: { modelId?: string } }
      const thread: LocalThread = {
        id: `local_${Math.random().toString(36).slice(2, 9)}`,
        title: body.title ?? 'Untitled build',
        status: 'idle',
        model: body.model?.modelId ?? 'claude-sonnet-4-5',
        projectId: null,
        llmCredits: 0,
        vmCredits: 0,
        updatedAt: now(),
        messages: [{ id: `m${Date.now()}`, source: 'user', text: body.message ?? '', createdAt: now() }],
      }
      data.threads.unshift(thread)
      save(data)
      return json(threadView(thread))
    }
    return json({ items: data.threads.map(threadView), cursor: null })
  }

  const threadMatch = route.match(/^\/threads\/([^/]+)$/)
  if (threadMatch) {
    const thread = data.threads.find((entry) => entry.id === threadMatch[1])
    if (!thread) return new Response('{"_tag":"capy/ThreadNotFound"}', { status: 404 })
    if (method === 'PATCH') {
      const body = JSON.parse(String(init.body ?? '{}')) as { title?: string }
      thread.title = body.title ?? thread.title
      save(data)
    }
    return json(threadView(thread))
  }

  const messagesMatch = route.match(/^\/threads\/([^/]+)\/messages$/)
  if (messagesMatch) {
    const thread = data.threads.find((entry) => entry.id === messagesMatch[1])
    return json({ items: thread?.messages ?? [], cursor: null, beforeCursor: null })
  }

  const messageMatch = route.match(/^\/threads\/([^/]+)\/message$/)
  if (messageMatch) {
    const thread = data.threads.find((entry) => entry.id === messageMatch[1])
    if (!thread) return new Response('{}', { status: 404 })
    const body = JSON.parse(String(init.body ?? '{}')) as { text?: string }
    thread.messages.push({ id: `m${Date.now()}`, source: 'user', text: body.text ?? '', createdAt: now() })
    thread.messages.push({ id: `m${Date.now() + 1}`, source: 'assistant', text: REPLY, createdAt: now() })
    thread.llmCredits += 12
    thread.updatedAt = now()
    save(data)
    return json({ id: `m${Date.now()}`, deduped: false })
  }

  if (/^\/threads\/[^/]+\/(interrupt|archive)$/.test(route)) return json({ id: 'ok', deduped: false })

  if (route === '/models') {
    return json({
      items: [
        { id: 'claude-sonnet-4-5', name: 'Claude Sonnet 4.5', billing: 'Local', route: 'capy', reasoningModes: ['low', 'medium', 'high'], fast: false, pro: false, ultrafast: false },
        { id: 'claude-haiku-4-5', name: 'Claude Haiku 4.5', billing: 'Local', route: 'capy', reasoningModes: ['none', 'low'], fast: true, pro: false, ultrafast: false },
      ],
      default: { modelId: 'claude-sonnet-4-5', source: 'local' },
    })
  }

  if (route === '/usage/balance') {
    return json({ currency: 'USD', remainingDollars: 42, unlimited: false, periodStart: iso(60 * 24 * 30), periodEnd: iso(-60 * 24 * 30) })
  }
  if (route === '/usage/series') {
    const day = 86_400_000
    const items = Array.from({ length: 14 }, (_, index) => {
      const start = new Date(Date.now() - (13 - index) * day)
      const llm = 0.4 + Math.abs(Math.sin(index * 1.7)) * 2.2
      const vm = 0.15 + Math.abs(Math.cos(index * 0.9)) * 0.7
      return {
        start: start.toISOString(),
        end: start.toISOString(),
        dimensions: { threadId: data.threads[index % data.threads.length]?.id ?? null },
        llmDollars: llm,
        imageDollars: 0,
        vmDollars: vm,
        standaloneTokenFeeDollars: 0,
        billedDollars: llm + vm,
        tokens: { inputTokens: 90_000, outputTokens: 12_000, cacheReadTokens: 20_000, cacheWriteTokens: 4000 },
      }
    })
    return json({ currency: 'USD', from: items[0].start, to: now(), granularity: 'day', groupBy: ['thread'], items, cursor: null })
  }
  if (route === '/usage') {
    return json({
      from: iso(60 * 24 * 30).slice(0, 10),
      to: now().slice(0, 10),
      totals: { llmDollars: 18.4, imageDollars: 0, vmDollars: 4.2, totalDollars: 22.6, standaloneTokenFeeDollars: 0, billedDollars: 22.6 },
      tokens: { inputTokens: 1_260_000, outputTokens: 180_000, cacheReadTokens: 320_000, cacheWriteTokens: 60_000 },
      members: [],
      models: [
        { model: 'claude-sonnet-4-5', label: 'Claude Sonnet 4.5', dollars: 12.1, unbilled: false, tokens: { inputTokens: 800_000, outputTokens: 120_000, cacheReadTokens: 200_000, cacheWriteTokens: 40_000 } },
        { model: 'claude-haiku-4-5', label: 'Claude Haiku 4.5', dollars: 6.3, unbilled: false, tokens: { inputTokens: 460_000, outputTokens: 60_000, cacheReadTokens: 120_000, cacheWriteTokens: 20_000 } },
      ],
      images: [],
    })
  }

  if (route === '/projects') {
    return json({
      items: [
        { id: 'local_proj_ledger', name: 'Ledger', description: 'Invoice OCR', code: 'LED', visibility: 'private', repos: [{ fullName: 'local/ledger' }], createdAt: now(), updatedAt: now() },
        { id: 'local_proj_atlas', name: 'Atlas', description: 'Trail maps', code: 'ATL', visibility: 'private', repos: [{ fullName: 'local/atlas' }], createdAt: now(), updatedAt: now() },
      ],
    })
  }
  if (route === '/folders') return json({ items: [{ id: 'local_ship', name: 'Shipping', kind: 'custom', visibility: 'private', section: 'threads', createdAt: now(), updatedAt: now() }] })
  if (route === '/automations') return json({ items: [{ id: 'local_auto', projectId: 'local_proj_ledger', name: 'Morning standup', description: 'Summary at 08:00', prompt: 'Summarise yesterday.', triggers: [{ type: 'schedule', cron: '0 8 * * *', timezone: 'UTC' }] }] })
  if (route === '/issues') {
    return json({
      items: [
        { id: 'local_issue', code: 'LOC-1', number: 1, projectId: 'local_proj_ledger', title: 'Try local mode: create an issue here and it stays in this browser', state: { id: 'st', name: 'Todo', type: 'open' }, priority: 'normal', dueAt: null },
      ],
      cursor: null,
    })
  }
  if (route === '/issue-states') return json({ items: [{ id: 'st', name: 'Todo', type: 'open' }, { id: 'done', name: 'Done', type: 'closed' }] })
  if (/^\/issues\/[A-Z]+-\d+$/.test(route)) {
    return json({ id: 'local_issue', code: route.split('/').pop(), title: 'Local issue', state: { id: 'st', name: 'Todo', type: 'open' }, priority: 'normal', description: 'Issues created in local mode never leave this browser.' })
  }
  if (/^\/issues\/[A-Z]+-\d+\/(comments|timeline)$/.test(route)) return json({ items: [] })
  if (route === '/captains') return json({ items: [] })
  if (/^\/captains\/[^/]+\/crew$/.test(route)) return json({ items: [] })
  if (/^\/threads\/[^/]+\/(subagents|attachments)$/.test(route)) return json({ items: [] })

  return new Response('{}', { status: 200 })
}
