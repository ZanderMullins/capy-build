#!/usr/bin/env node
/**
 * A tiny stand-in for the Capy API so the client can be exercised without a key.
 *
 *   node scripts/mock-api.mjs            # listens on http://127.0.0.1:8787
 *
 * Then point Capy Build at http://127.0.0.1:8787/api/v1 (Settings → API base URL)
 * and use any key you like. It implements the subset of the contract this app
 * calls: threads, transcripts, messages, interrupt, archive, models, usage, and
 * an SSE stream that replays a short agent run.
 */
import { createServer } from 'node:http'

const PORT = Number(process.env.MOCK_PORT ?? 8787)
const now = () => new Date().toISOString()
const id = (prefix) => prefix + Math.random().toString(36).slice(2, 12)

const usage = (llm, vm) => ({ llmCredits: llm, imageCredits: 0, vmCredits: vm, totalCredits: llm + vm })

const projects = [
  {
    id: 'proj_mock_ledger',
    name: 'Ledger',
    description: 'Invoice OCR and the finance surface around it.',
    code: 'LED',
    visibility: 'org',
    repos: [{ fullName: 'acme/ledger-web', defaultBranch: 'main' }, { fullName: 'acme/ledger-ocr', defaultBranch: 'main' }],
    createdAt: now(),
    updatedAt: now(),
  },
  {
    id: 'proj_mock_atlas',
    name: 'Atlas',
    description: 'Trail maps for hikers.',
    code: 'ATL',
    visibility: 'private',
    repos: [{ fullName: 'acme/atlas-app', defaultBranch: 'main' }],
    createdAt: now(),
    updatedAt: now(),
  },
]

const automations = [
  {
    id: 'auto_mock_standup',
    projectId: 'proj_mock_ledger',
    name: 'Morning standup',
    description: 'Summarises yesterday across every build.',
    prompt: 'Review yesterday. Report what shipped, what is blocked, and total spend by thread.',
    triggers: [{ type: 'schedule', cron: '0 8 * * *', timezone: 'Asia/Singapore' }],
  },
]

const subagents = {
  jam_mock_ledger: [
    {
      id: 'sub_mock_1',
      threadId: 'jam_mock_ledger',
      parentId: 'jam_mock_ledger',
      subagentPath: '1',
      taskPath: '1',
      title: 'Parser tests',
      status: 'working',
      archived: false,
      usage: usage(640, 90),
      createdAt: now(),
      updatedAt: now(),
      lastActivityAt: now(),
    },
    {
      id: 'sub_mock_2',
      threadId: 'jam_mock_ledger',
      parentId: 'jam_mock_ledger',
      subagentPath: '2',
      taskPath: '2',
      title: 'CSV export',
      status: 'done',
      archived: false,
      usage: usage(310, 60),
      createdAt: now(),
      updatedAt: now(),
      lastActivityAt: now(),
    },
  ],
}

const subagentMessages = {
  sub_mock_1: [
    { id: 'subm_1', source: 'user', text: 'Write tests for the invoice parser, including the malformed total row.', createdAt: now() },
    { id: 'subm_2', source: 'assistant', text: 'Added 14 tests; 12 pass, 2 reveal that totals with a trailing dash parse as zero.', createdAt: now() },
  ],
  sub_mock_2: [
    { id: 'subm_3', source: 'user', text: 'Export line items to CSV with a stable column order.', createdAt: now() },
    { id: 'subm_4', source: 'assistant', text: 'CSV export is done and covered by a round-trip test.', createdAt: now() },
  ],
}

const attachments = {
  jam_mock_ledger: [
    {
      id: 'file_mock_invoice',
      name: 'invoice-sample.pdf',
      mediaType: 'application/pdf',
      sizeBytes: 184_320,
      title: 'Sample invoice used to prove the parser',
      messageId: '01JLEDGER0000000002',
      source: 'user',
      createdAt: now(),
    },
    {
      id: 'file_mock_shot',
      name: 'upload-flow.png',
      mediaType: 'image/png',
      sizeBytes: 92_140,
      messageId: 'live-jam_mock_ledger',
      source: 'assistant',
      createdAt: now(),
    },
  ],
}

const uploads = new Map()
const issues = []
const reviewRounds = new Map()

const threads = [
  {
    id: 'jam_mock_ledger',
    projectId: 'proj_mock_ledger',
    title: 'Ledger — invoice OCR',
    status: 'working',
    archived: false,
    lastModelId: 'claude-sonnet-4-5',
    usage: usage(1840, 320),
    createdAt: now(),
    updatedAt: now(),
    lastActivityAt: now(),
    hasUnreads: false,
  },
  {
    id: 'jam_mock_atlas',
    projectId: 'proj_mock_atlas',
    title: 'Atlas — maps for hikers',
    status: 'idle',
    archived: false,
    lastModelId: 'claude-haiku-4-5',
    usage: usage(420, 110),
    createdAt: now(),
    updatedAt: now(),
    lastActivityAt: new Date(Date.now() - 3600_000).toISOString(),
    hasUnreads: false,
  },
  {
    id: 'jam_mock_shard',
    projectId: null,
    title: 'Shard — deploy bot',
    status: 'failed',
    archived: false,
    lastModelId: 'gpt-5-codex',
    usage: usage(9800, 2400),
    createdAt: now(),
    updatedAt: now(),
    lastActivityAt: new Date(Date.now() - 86_400_000).toISOString(),
    hasUnreads: true,
  },
]

const messages = {
  jam_mock_ledger: [
    { id: '01JLEDGER0000000001', source: 'user', text: 'Build invoice OCR: upload a PDF, extract line items, and export CSV.', createdAt: now() },
    {
      id: '01JLEDGER0000000002',
      source: 'assistant',
      text: '## Plan\n\n1. Scaffold a Vite + React app with an upload surface.\n2. Wire OCR extraction and a **CSV export**.\n3. Add tests around the parser.\n\nStarting with the scaffold now.',
      model: 'claude-sonnet-4-5',
      callId: 'toolu_mock_1',
      createdAt: now(),
    },
    { id: 'toolu_mock_2x', source: 'tool', tool: 'bash', text: 'Running `npm create vite@latest ledger -- --template react-ts`', createdAt: now() },
    { id: 'toolu_mock_3x', source: 'tool', tool: 'edit', text: 'Created src/lib/ocr.ts, src/views/Upload.tsx', createdAt: now() },
  ],
  jam_mock_atlas: [
    { id: '01JATLAS00000000001', source: 'user', text: 'Add elevation profiles to the trail view.', createdAt: now() },
    { id: '01JATLAS00000000002', source: 'assistant', text: 'Done — the trail view now renders an elevation profile from the GeoJSON track. Tests pass.', model: 'claude-haiku-4-5', createdAt: now() },
  ],
  jam_mock_shard: [
    { id: '01JSHARD00000000001', source: 'user', text: 'Deploy the shard indexer to staging.', createdAt: now() },
    { id: '01JSHARD00000000002', source: 'assistant', text: 'Deploy failed: the staging credentials are expired. I need a fresh token before retrying.', model: 'gpt-5-codex', createdAt: now() },
  ],
}

const models = {
  items: [
    { id: 'claude-sonnet-4-5', name: 'Claude Sonnet 4.5', billing: 'Capy API', route: 'capy', reasoningModes: ['low', 'medium', 'high'], fast: false, pro: false, ultrafast: false },
    { id: 'claude-haiku-4-5', name: 'Claude Haiku 4.5', billing: 'Capy API', route: 'capy', reasoningModes: ['none', 'low'], fast: true, pro: false, ultrafast: false },
    { id: 'gpt-5-codex', name: 'GPT-5 Codex', billing: 'Capy API', route: 'capy', reasoningModes: ['medium', 'high'], fast: false, pro: true, ultrafast: false },
  ],
  default: { modelId: 'claude-sonnet-4-5', source: 'org', skips: [] },
}

const days = Array.from({ length: 14 }, (_, index) => {
  const date = new Date(Date.now() - (13 - index) * 86_400_000)
  const llm = 0.4 + Math.abs(Math.sin(index * 1.7)) * 2.6
  const vm = 0.15 + Math.abs(Math.cos(index * 0.9)) * 0.8
  return {
    start: date.toISOString().slice(0, 10) + 'T00:00:00.000Z',
    end: date.toISOString().slice(0, 10) + 'T23:59:59.999Z',
    dimensions: { threadId: threads[index % threads.length].id },
    llmDollars: llm,
    imageDollars: 0,
    vmDollars: vm,
    standaloneTokenFeeDollars: 0,
    billedDollars: llm + vm,
    tokens: { inputTokens: 120_000 + index * 9000, outputTokens: 18_000 + index * 1200, cacheReadTokens: 40_000, cacheWriteTokens: 8000 },
  }
})

function json(res, status, body) {
  const payload = JSON.stringify(body)
  res.writeHead(status, { 'Content-Type': 'application/json', 'Access-Control-Allow-Origin': '*' })
  res.end(payload)
}

function readBody(req) {
  return new Promise((resolve) => {
    let body = ''
    req.on('data', (chunk) => (body += chunk))
    req.on('end', () => {
      try {
        resolve(body ? JSON.parse(body) : {})
      } catch {
        resolve({})
      }
    })
  })
}

function streamThread(res, thread) {
  res.writeHead(200, {
    'Content-Type': 'text/event-stream',
    'Cache-Control': 'no-cache',
    Connection: 'keep-alive',
    'Access-Control-Allow-Origin': '*',
  })
  const send = (event, data, eventId) => {
    if (eventId) res.write(`id: ${eventId}\n`)
    res.write(`event: ${event}\ndata: ${JSON.stringify(data)}\n\n`)
  }

  send('status', { threadId: thread.id, status: thread.status })
  res.write('retry: 2000\n\n')

  const script = [
    [200, () => send('run', { phase: 'start' })],
    [500, () => send('turn', { phase: 'start' })],
    [900, () => send('tool_call', { callId: 'toolu_live_1', name: 'bash', text: 'Running `npm test`' })],
    [1400, () => send('assistant', { callId: 'toolu_live_2', text: 'Tests are green. ' })],
    [2000, () => send('assistant', { callId: 'toolu_live_2', text: 'Wiring the CSV export next.' })],
    [2600, () => send('turn', { phase: 'end', outcome: 'settled' })],
    [
      3000,
      () => {
        const existing = (messages[thread.id] ?? []).find((message) => message.id === 'live-' + thread.id)
        const entry = existing ?? {
          id: 'live-' + thread.id,
          source: 'assistant',
          callId: 'toolu_live_2',
          text: 'Tests are green. Wiring the CSV export next, then I will screenshot the upload flow.',
          model: 'claude-sonnet-4-5',
          createdAt: now(),
        }
        if (!existing) messages[thread.id] = [...(messages[thread.id] ?? []), entry]
        send('transcript', entry, entry.id)
        send('run', { phase: 'end' })
        send('status', { threadId: thread.id, status: 'idle' })
        thread.status = 'idle'
      },
    ],
  ]
  for (const [delay, run] of script) setTimeout(run, delay)

  const heartbeat = setInterval(() => res.write('event: heartbeat\ndata: {}\n\n'), 15_000)
  res.on('close', () => clearInterval(heartbeat))
}

const server = createServer(async (req, res) => {
  const url = new URL(req.url ?? '/', `http://127.0.0.1:${PORT}`)
  const path = url.pathname.replace(/^\/api\/v1/, '')
  const method = req.method ?? 'GET'

  if (path === '/threads' && method === 'GET') return json(res, 200, { items: threads, cursor: null })

  if (path === '/threads' && method === 'POST') {
    const body = await readBody(req)
    const thread = {
      id: id('jam_mock_'),
      projectId: null,
      title: body.title ?? 'Untitled build',
      status: 'working',
      archived: false,
      lastModelId: body.model?.modelId ?? 'claude-sonnet-4-5',
      usage: usage(0, 0),
      createdAt: now(),
      updatedAt: now(),
      lastActivityAt: now(),
      hasUnreads: false,
    }
    threads.unshift(thread)
    messages[thread.id] = [{ id: id('01J'), source: 'user', text: body.message ?? '', createdAt: now() }]
    return json(res, 200, thread)
  }

  const threadMatch = path.match(/^\/threads\/([^/]+)$/)
  if (threadMatch && method === 'GET') {
    const thread = threads.find((item) => item.id === threadMatch[1])
    return thread ? json(res, 200, thread) : json(res, 404, { _tag: 'capy/ThreadNotFound' })
  }
  if (threadMatch && method === 'PATCH') {
    const body = await readBody(req)
    const thread = threads.find((item) => item.id === threadMatch[1])
    if (!thread) return json(res, 404, { _tag: 'capy/ThreadNotFound' })
    thread.title = body.title ?? thread.title
    return json(res, 200, thread)
  }

  const streamMatch = path.match(/^\/threads\/([^/]+)\/stream$/)
  if (streamMatch) {
    const thread = threads.find((item) => item.id === streamMatch[1])
    if (!thread) return json(res, 404, { _tag: 'capy/ThreadNotFound' })
    return streamThread(res, thread)
  }

  const messagesMatch = path.match(/^\/threads\/([^/]+)\/messages$/)
  if (messagesMatch) {
    return json(res, 200, { items: messages[messagesMatch[1]] ?? [], cursor: null, beforeCursor: null })
  }

  const messageMatch = path.match(/^\/threads\/([^/]+)\/message$/)
  if (messageMatch && method === 'POST') {
    const body = await readBody(req)
    const entry = { id: id('01J'), source: 'user', text: body.text ?? '', createdAt: now() }
    messages[messageMatch[1]] = [...(messages[messageMatch[1]] ?? []), entry]
    return json(res, 200, { id: entry.id, deduped: false })
  }

  const actionMatch = path.match(/^\/threads\/([^/]+)\/(interrupt|archive)$/)
  if (actionMatch) {
    const thread = threads.find((item) => item.id === actionMatch[1])
    if (thread && actionMatch[2] === 'archive') {
      thread.archived = true
      thread.status = 'archived'
    }
    return json(res, 200, { id: id('01J'), deduped: false })
  }

  if (path === '/models') return json(res, 200, models)

  if (path === '/usage/balance') {
    return json(res, 200, {
      currency: 'USD',
      remainingDollars: 41.28,
      unlimited: false,
      periodStart: days[0].start,
      periodEnd: new Date(Date.now() + 12 * 86_400_000).toISOString(),
    })
  }

  if (path === '/usage/series') {
    return json(res, 200, {
      currency: 'USD',
      from: days[0].start,
      to: now(),
      granularity: 'day',
      groupBy: ['thread'],
      items: days,
      cursor: null,
    })
  }

  if (path === '/usage') {
    const totals = days.reduce(
      (sum, day) => ({
        llmDollars: sum.llmDollars + day.llmDollars,
        imageDollars: 0,
        vmDollars: sum.vmDollars + day.vmDollars,
        totalDollars: sum.totalDollars + day.billedDollars,
        standaloneTokenFeeDollars: 0,
        billedDollars: sum.billedDollars + day.billedDollars,
      }),
      { llmDollars: 0, imageDollars: 0, vmDollars: 0, totalDollars: 0, standaloneTokenFeeDollars: 0, billedDollars: 0 },
    )
    return json(res, 200, {
      from: days[0].start.slice(0, 10),
      to: now().slice(0, 10),
      totals,
      tokens: {
        inputTokens: days.reduce((sum, day) => sum + day.tokens.inputTokens, 0),
        outputTokens: days.reduce((sum, day) => sum + day.tokens.outputTokens, 0),
        cacheReadTokens: days.reduce((sum, day) => sum + day.tokens.cacheReadTokens, 0),
        cacheWriteTokens: days.reduce((sum, day) => sum + day.tokens.cacheWriteTokens, 0),
      },
      members: [],
      models: models.items.map((model, index) => ({
        model: model.id,
        label: model.name,
        dollars: 4.2 / (index + 1),
        unbilled: false,
        tokens: days[0].tokens,
      })),
      images: [],
    })
  }

  if (path === '/projects') return json(res, 200, { items: projects })

  if (path === '/captains' && method === 'GET') {
    return json(res, 200, {
      items: [
        {
          id: 'cap_mock_1',
          projectId: 'proj_mock_ledger',
          title: 'Ledger shipping captain',
          status: 'working',
          archived: false,
          usage: usage(3200, 900),
          createdAt: now(),
          updatedAt: now(),
          lastActivityAt: now(),
        },
      ],
    })
  }
  if (path === '/captains' && method === 'POST') {
    const body = await readBody(req)
    return json(res, 200, {
      id: id('cap_mock_'),
      projectId: body.projectId ?? null,
      title: body.name,
      status: 'idle',
      archived: false,
      usage: usage(0, 0),
      createdAt: now(),
      updatedAt: now(),
      lastActivityAt: now(),
    })
  }

  if (path === '/reviews' && method === 'POST') {
    const body = await readBody(req)
    const requestId = id('rev_req_')
    reviewRounds.set(requestId, {
      requestId,
      reviewId: id('rev_'),
      repo: body.repo,
      prNumber: body.prNumber,
      status: 'running',
      headSha: 'deadbeefdeadbeefdeadbeefdeadbeefdeadbeef',
      findings: [],
    })
    setTimeout(() => {
      const round = reviewRounds.get(requestId)
      if (!round) return
      round.status = 'completed'
      round.findings = [
        {
          id: 'f1',
          severity: 'high',
          summary: 'The retry loop can spin forever when the upstream 5xx never clears.',
          file: 'src/lib/retry.ts',
          status: 'open',
        },
        {
          id: 'f2',
          severity: 'medium',
          summary: 'The new handler swallows a rejected promise, so failures never surface.',
          file: 'src/routes/webhook.ts',
          status: 'open',
        },
        { id: 'f3', severity: 'low', summary: 'Prefer a named type over an inline object here.', file: 'src/types.ts', status: 'open' },
      ]
    }, 3200)
    return json(res, 200, {
      reviewId: id('rev_'),
      requestId,
      threadId: 'jam_mock_ledger',
      headSha: 'deadbeefdeadbeefdeadbeefdeadbeefdeadbeef',
      adopted: false,
    })
  }
  const roundMatch = path.match(/^\/reviews\/rounds\/([^/]+)$/)
  if (roundMatch) {
    const round = reviewRounds.get(roundMatch[1])
    return round ? json(res, 200, round) : json(res, 404, { _tag: 'capy/ReviewRoundNotFound' })
  }

  const issueMatch = path.match(/^\/issues\/([A-Z]+-\d+)$/)
  if (issueMatch && method === 'GET') {
    const found = issues.find((entry) => entry.code === issueMatch[1])
    return json(
      res,
      200,
      found ?? {
        id: 'iss_12',
        code: issueMatch[1],
        number: 12,
        projectId: 'proj_mock_ledger',
        title: 'Totals with a trailing dash parse as zero',
        state: { id: 'st_prog', name: 'In progress', type: 'open' },
        priority: 'high',
        dueAt: null,
        description: 'Invoices where the total row ends with a dash are parsed as 0.00 instead of the carried subtotal.',
      },
    )
  }
  if (issueMatch && method === 'PATCH') {
    const body = await readBody(req)
    const found = issues.find((entry) => entry.code === issueMatch[1])
    const updated = found ?? {
      id: 'iss_12',
      code: issueMatch[1],
      title: 'Totals with a trailing dash parse as zero',
      priority: 'high',
    }
    if (body.stateId) updated.state = { id: body.stateId, name: body.stateId === 'st_done' ? 'Done' : 'In progress', type: body.stateId === 'st_done' ? 'closed' : 'open' }
    return json(res, 200, updated)
  }
  const commentsMatch = path.match(/^\/issues\/([A-Z]+-\d+)\/comments$/)
  if (commentsMatch && method === 'GET') {
    return json(res, 200, {
      items: [
        {
          id: 'c1',
          author: { name: 'Maya Chen' },
          body: 'Reproduced on the March batch — every invoice with a dash total is off by the freight line.',
          createdAt: now(),
        },
      ],
    })
  }
  if (commentsMatch && method === 'POST') {
    const body = await readBody(req)
    return json(res, 200, { id: id('c_'), author: { name: 'you' }, body: body.body, createdAt: now() })
  }

  if (path === '/reviews/findings/status') return json(res, 200, { ok: true })

  const crewMatch = path.match(/^\/captains\/([^/]+)\/crew$/)
  if (crewMatch && method === 'GET') {
    return json(res, 200, { items: threads.slice(0, 2) })
  }
  if (/^\/captains\/[^/]+\/crew\/[^/]+$/.test(path) && method === 'DELETE') {
    return json(res, 200, { ok: true })
  }

  const envWrite = path.match(/^\/projects\/([^/]+)\/environment-variables$/)
  if (envWrite && (method === 'PUT' || method === 'DELETE')) {
    return json(res, 200, { ok: true })
  }

  const timelineMatch = path.match(/^\/issues\/([A-Z]+-\d+)\/timeline$/)
  if (timelineMatch) {
    return json(res, 200, {
      items: [
        { id: 't1', kind: 'created', actor: { name: 'Maya Chen' }, createdAt: now() },
        { id: 't2', kind: 'state_changed', actor: { name: 'Capy' }, createdAt: now() },
        { id: 't3', kind: 'linked', actor: { name: 'Zander' }, createdAt: now() },
      ],
    })
  }

  if (/^\/threads\/[^/]+\/(subscribe|unsubscribe|join|takeover)$/.test(path)) {
    return json(res, 200, { ok: true })
  }

  if (path === '/folders') {
    return json(res, 200, {
      items: [
        { id: 'fold_ship', name: 'Shipping', kind: 'custom', visibility: 'private', section: 'threads', createdAt: now(), updatedAt: now() },
        { id: 'fold_later', name: 'Later', kind: 'custom', visibility: 'private', section: 'threads', createdAt: now(), updatedAt: now() },
      ],
    })
  }
  if (/^\/folders\/[^/]+\/threads$/.test(path)) {
    const body = await readBody(req)
    return json(res, 200, { filed: (body.threadIds ?? []).length })
  }

  if (path === '/issue-states') {
    return json(res, 200, {
      items: [
        { id: 'st_todo', name: 'Todo', type: 'open', color: 'gray', icon: 'empty' },
        { id: 'st_prog', name: 'In progress', type: 'open', color: 'blue', icon: 'progress' },
        { id: 'st_done', name: 'Done', type: 'closed', color: 'green', icon: 'check' },
      ],
    })
  }
  if (path === '/issues' && method === 'GET') {
    return json(res, 200, {
      items: [
        { id: 'iss_1', code: 'LED-12', number: 12, projectId: 'proj_mock_ledger', title: 'Totals with a trailing dash parse as zero', state: { id: 'st_prog', name: 'In progress', type: 'open' }, priority: 'high', dueAt: null },
        { id: 'iss_2', code: 'LED-11', number: 11, projectId: 'proj_mock_ledger', title: 'CSV export drops the last column on Windows line endings', state: { id: 'st_todo', name: 'Todo', type: 'open' }, priority: 'normal', dueAt: null },
        { id: 'iss_3', code: 'ATL-4', number: 4, projectId: 'proj_mock_atlas', title: 'Elevation profile overshoots at the summit', state: { id: 'st_done', name: 'Done', type: 'closed' }, priority: 'low', dueAt: null },
      ],
      cursor: null,
    })
  }
  if (path === '/issues' && method === 'POST') {
    const body = await readBody(req)
    const entry = {
      id: id('iss_'),
      code: `NEW-${Math.floor(Math.random() * 90) + 10}`,
      number: 99,
      projectId: body.projectId,
      title: body.title,
      state: { id: 'st_todo', name: 'Todo', type: 'open' },
      priority: body.priority ?? 'normal',
      dueAt: null,
    }
    issues.unshift(entry)
    return json(res, 200, entry)
  }

  const envMatch = path.match(/^\/projects\/([^/]+)\/environment-variables$/)
  if (envMatch) {
    return json(res, 200, {
      items: [
        { name: 'DATABASE_URL', description: 'Primary Postgres', updatedAt: now() },
        { name: 'STRIPE_SECRET_KEY', description: null, updatedAt: now() },
      ],
    })
  }

  const versionsMatch = path.match(/^\/threads\/([^/]+)\/messages\/([^/]+)\/versions$/)
  if (versionsMatch) {
    return json(res, 200, { items: [{ id: versionsMatch[2], text: 'original', createdAt: now() }] })
  }
  if (path === '/automations' && method === 'GET') return json(res, 200, { items: automations, cursor: null })
  if (path === '/automations' && method === 'POST') {
    const body = await readBody(req)
    const automation = {
      id: id('auto_mock_'),
      projectId: body.projectId,
      name: body.name,
      description: body.description ?? null,
      prompt: body.prompt,
      triggers: body.triggers ?? [],
    }
    automations.unshift(automation)
    return json(res, 200, automation)
  }

  if (path === '/threads/pin') {
    const body = await readBody(req)
    return json(res, 200, { updated: (body.threadIds ?? []).length })
  }

  const subagentsMatch = path.match(/^\/threads\/([^/]+)\/subagents$/)
  if (subagentsMatch) return json(res, 200, { items: subagents[subagentsMatch[1]] ?? [], cursor: null })

  const subagentMessagesMatch = path.match(/^\/subagents\/([^/]+)\/messages$/)
  if (subagentMessagesMatch) {
    return json(res, 200, { items: subagentMessages[subagentMessagesMatch[1]] ?? [], cursor: null })
  }

  const attachmentsMatch = path.match(/^\/threads\/([^/]+)\/attachments$/)
  if (attachmentsMatch) {
    return json(res, 200, { items: attachments[attachmentsMatch[1]] ?? [], cursor: null, beforeCursor: null })
  }

  const downloadMatch = path.match(/^\/threads\/([^/]+)\/attachments\/([^/]+)\/download$/)
  if (downloadMatch) {
    res.writeHead(200, { 'Content-Type': 'application/octet-stream' })
    return res.end(Buffer.from('mock attachment bytes'))
  }

  if (path === '/files' && method === 'POST') {
    const body = await readBody(req)
    const targets = (body.files ?? []).map((file) => {
      const fileId = id('file_mock_')
      uploads.set(fileId, file)
      return { fileId, url: `http://127.0.0.1:${PORT}/upload/${fileId}`, expiresAt: now() }
    })
    return json(res, 200, { targets })
  }

  const uploadMatch = path.match(/^\/upload\/([^/]+)$/)
  if (uploadMatch && method === 'PUT') {
    req.resume()
    return json(res, 200, { ok: true })
  }

  const stateMatch = path.match(/^\/threads\/([^/]+)\/(unread|unarchive|regenerate-title)$/)
  if (stateMatch) {
    const thread = threads.find((item) => item.id === stateMatch[1])
    if (!thread) return json(res, 404, { _tag: 'capy/ThreadNotFound' })
    if (stateMatch[2] === 'unread') thread.hasUnreads = true
    if (stateMatch[2] === 'unarchive') {
      thread.archived = false
      thread.status = 'idle'
    }
    if (stateMatch[2] === 'regenerate-title') thread.title = 'Ledger — invoice OCR (regenerated)'
    return json(res, 200, thread)
  }

  json(res, 404, { _tag: 'capy/NotFound', message: `No mock route for ${method} ${path}` })
})

server.listen(PORT, '127.0.0.1', () => {
  console.log(`mock Capy API listening on http://127.0.0.1:${PORT}/api/v1`)
})
