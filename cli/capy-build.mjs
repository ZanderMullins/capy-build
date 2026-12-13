#!/usr/bin/env node
/**
 * capy-build — the terminal client for the Capy platform.
 *
 * Every documented endpoint is reachable through `capy-build call <operation>`,
 * and the verbs below are shorthands for the ones people type all day.
 *
 *   export CAPY_API_KEY=...
 *   capy-build threads list --limit 5
 *   capy-build threads new "fix the failing test in this repo"
 *   capy-build say <threadId> "now add a regression test"
 *   capy-build watch <threadId>
 *   capy-build automations trigger <automationId>
 *   capy-build ops --tag issues
 *
 * Flags: --base <url>, --json, --quiet, --key <token>, and any field as --field value.
 * Environment: CAPY_API_KEY (required), CAPY_API_BASE (default https://api.capy.ai/api/v1)
 */

import { readFileSync, existsSync } from 'node:fs'
import { homedir } from 'node:os'
import { join, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'

const here = dirname(fileURLToPath(import.meta.url))
const table = JSON.parse(readFileSync(join(here, 'operations.json'), 'utf8'))
const OPERATIONS = table.operations

const DEFAULT_BASE = 'https://api.capy.ai/api/v1'
const DEFAULT_SECRET = join(homedir(), '.capy', 'build-token')

function readFlag(argv, name) {
  const index = argv.indexOf(`--${name}`)
  if (index === -1) return undefined
  return argv[index + 1]
}

function parseArgs(argv) {
  const positional = []
  const fields = {}
  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i]
    if (!arg.startsWith('--')) {
      positional.push(arg)
      continue
    }
    const body = arg.slice(2)
    const eq = body.indexOf('=')
    if (eq !== -1) {
      fields[body.slice(0, eq)] = body.slice(eq + 1)
      continue
    }
    const next = argv[i + 1]
    if (next === undefined || next.startsWith('--')) fields[body] = true
    else {
      fields[body] = next
      i += 1
    }
  }
  return { positional, fields }
}

function token(fields) {
  const explicit = fields.key ?? process.env.CAPY_API_KEY
  if (explicit) return String(explicit)
  if (existsSync(DEFAULT_SECRET)) return readFileSync(DEFAULT_SECRET, 'utf8').trim()
  return null
}

function coerce(value) {
  if (value === 'true') return true
  if (value === 'false') return false
  if (value === 'null') return null
  if (/^-?\d+$/.test(value)) return Number(value)
  if (value.startsWith('{') || value.startsWith('[')) {
    try {
      return JSON.parse(value)
    } catch {
      return value
    }
  }
  return value
}

function buildUrl(operation, fields) {
  let path = operation.path
  for (const param of operation.pathParams) {
    const value = fields[param]
    if (value === undefined) throw new Error(`${operation.id} needs --${param}`)
    path = path.replace(`{${param}}`, encodeURIComponent(String(value)))
  }
  const search = new URLSearchParams()
  for (const key of operation.query) {
    const value = fields[key]
    if (value === undefined || value === true) continue
    search.set(key, String(value))
  }
  const qs = search.toString()
  return qs ? `${path}?${qs}` : path
}

function buildBody(operation, fields) {
  if (fields.body !== undefined) {
    return typeof fields.body === 'string' ? JSON.parse(fields.body) : fields.body
  }
  if (!operation.body) return undefined
  const reserved = new Set([
    'key', 'base', 'json', 'quiet', 'body', 'help',
    ...operation.pathParams, ...operation.query, ...operation.header,
  ])
  const body = {}
  for (const [key, value] of Object.entries(fields)) {
    if (reserved.has(key)) continue
    body[key] = coerce(value)
  }
  return Object.keys(body).length ? body : undefined
}

async function request(operation, fields) {
  const base = String(fields.base ?? process.env.CAPY_API_BASE ?? DEFAULT_BASE).replace(/\/$/, '')
  const key = token(fields)
  if (!key) {
    console.error('No API key. Set CAPY_API_KEY, pass --key, or write ~/.capy/build-token.')
    process.exit(2)
  }
  const url = `${base}${buildUrl(operation, fields)}`
  const body = buildBody(operation, fields)
  const response = await fetch(url, {
    method: operation.method,
    headers: {
      Authorization: `Bearer ${key}`,
      Accept: 'application/json',
      ...(body ? { 'Content-Type': 'application/json' } : {}),
      'User-Agent': 'capy-build-cli/0.2',
    },
    body: body ? JSON.stringify(body) : undefined,
  })
  const text = await response.text()
  let payload
  try {
    payload = text ? JSON.parse(text) : undefined
  } catch {
    payload = text
  }
  if (!response.ok) {
    const message = payload?.message ?? payload?.error ?? response.statusText
    throw Object.assign(new Error(`${response.status} ${payload?._tag ?? ''} ${message}`.trim()), {
      status: response.status,
      payload,
    })
  }
  return payload
}

function print(value, fields) {
  if (fields.quiet) return
  if (fields.json || typeof value === 'string') {
    console.log(typeof value === 'string' ? value : JSON.stringify(value, null, 2))
    return
  }
  if (!value || typeof value !== 'object') {
    console.log(String(value))
    return
  }
  if (Array.isArray(value.items)) {
    for (const item of value.items) {
      const id = item.id ?? item.code ?? ''
      const status = item.status ?? item.state ?? ''
      const title = item.title ?? item.name ?? item.text ?? ''
      console.log([id, status, title].filter(Boolean).join('  '))
    }
    if (value.cursor) console.log(`\nnext cursor: ${value.cursor}`)
    return
  }
  console.log(JSON.stringify(value, null, 2))
}

function findOperation(id) {
  return OPERATIONS.find((operation) => operation.id === id)
}

function resolveVerb(group, verb) {
  const candidates = OPERATIONS.filter((operation) => operation.id.startsWith(`${group}.`))
  if (!candidates.length) return undefined
  const exact = candidates.find((operation) => operation.id === `${group}.${verb}`)
  if (exact) return exact
  const aliases = {
    new: 'create',
    add: 'create',
    rm: 'delete',
    remove: 'delete',
    ls: 'list',
    show: 'get',
    send: 'send',
  }
  const alias = aliases[verb]
  if (alias) {
    const hit = candidates.find((operation) => operation.id === `${group}.${alias}`)
    if (hit) return hit
  }
  return candidates.find((operation) => operation.id.toLowerCase().includes(String(verb).toLowerCase()))
}

async function watchThread(threadId, fields) {
  const operation = findOperation('streams.thread')
  const base = String(fields.base ?? process.env.CAPY_API_BASE ?? DEFAULT_BASE).replace(/\/$/, '')
  const key = token(fields)
  const response = await fetch(`${base}/threads/${threadId}/stream`, {
    headers: { Authorization: `Bearer ${key}`, Accept: 'text/event-stream', 'User-Agent': 'capy-build-cli/0.2' },
  })
  if (!response.ok || !response.body) throw new Error(`stream failed: ${response.status}`)
  const reader = response.body.getReader()
  const decoder = new TextDecoder()
  let buffer = ''
  for (;;) {
    const { done, value } = await reader.read()
    if (done) break
    buffer += decoder.decode(value, { stream: true })
    const frames = buffer.split('\n\n')
    buffer = frames.pop() ?? ''
    for (const frame of frames) {
      const lines = frame.split('\n')
      const data = lines.filter((line) => line.startsWith('data:')).map((line) => line.slice(5).trim()).join('\n')
      if (!data || data === '[DONE]') continue
      let event
      try {
        event = JSON.parse(data)
      } catch {
        console.log(data)
        continue
      }
      const kind = event.kind ?? event.type ?? event.source ?? 'event'
      const text = event.text ?? event.message ?? event.title ?? event.error ?? ''
      console.log(`\x1b[2m${kind}\x1b[0m ${typeof text === 'string' ? text : JSON.stringify(text)}`)
    }
  }
  void operation
}

function usage() {
  console.log(`capy-build — Capy platform CLI

  threads list|get|new|rename|archive|unarchive|pin|read|subagents
  say <threadId> <text>            send a message (delivery defaults to queue)
  watch <threadId>                 follow a thread's event stream
  messages list <threadId>         transcript
  issues list|get|create|update|comment|states|labels
  automations list|get|create|enable|disable|delete|trigger|runs|batches
  reviews start|pull|settings|round
  projects list|get|env
  usage balance|series|report
  models list   docks list   users list   captains list
  call <operationId> [--field value]      any of the ${OPERATIONS.length} documented operations
  ops [--tag <tag>] [--search text]       discover operations

Global flags: --base <url> --key <token> --json --quiet
Environment: CAPY_API_KEY, CAPY_API_BASE`)
}

async function main() {
  const argv = process.argv.slice(2)
  const { positional, fields } = parseArgs(argv)
  const [group, verb, ...rest] = positional

  if (!group || group === 'help' || fields.help) {
    usage()
    return
  }

  if (group === 'ops') {
    const tag = fields.tag
    const search = fields.search?.toLowerCase()
    for (const operation of OPERATIONS) {
      if (tag && operation.tag !== tag) continue
      if (search && !`${operation.id} ${operation.summary}`.toLowerCase().includes(search)) continue
      console.log(`${operation.id.padEnd(34)} ${operation.method.padEnd(6)} ${operation.path}  ${operation.summary}`)
    }
    return
  }

  if (group === 'call') {
    const operation = findOperation(verb)
    if (!operation) {
      console.error(`Unknown operation ${verb}. Try: capy-build ops --search ${verb}`)
      process.exit(2)
    }
    print(await request(operation, fields), fields)
    return
  }

  if (group === 'watch') {
    await watchThread(verb, fields)
    return
  }

  if (group === 'say') {
    const [text] = rest.length ? rest : [fields.text]
    if (!verb || !text) {
      console.error('usage: capy-build say <threadId> <text>')
      process.exit(2)
    }
    const operation = findOperation('messages.send')
    const result = await request(operation, {
      ...fields,
      threadId: verb,
      body: JSON.stringify({
        text,
        delivery: fields.delivery ?? 'queue',
        clientKey: crypto.randomUUID(),
      }),
    })
    print(result, fields)
    return
  }

  if (group === 'threads' && verb === 'new') {
    const message = rest.join(' ')
    if (!message) {
      console.error('usage: capy-build threads new "<what to build>"')
      process.exit(2)
    }
    const result = await request(findOperation('threads.create'), {
      ...fields,
      body: JSON.stringify({ message, requestId: crypto.randomUUID() }),
    })
    print(result, fields)
    return
  }

  if (group === 'messages' && verb === 'list') {
    print(await request(findOperation('messages.list'), { ...fields, threadId: rest[0] ?? fields.threadId }), fields)
    return
  }

  const operation = resolveVerb(group, verb)
  if (!operation) {
    console.error(`No operation for ${group} ${verb ?? ''}`.trim())
    usage()
    process.exit(2)
  }
  operation.pathParams.forEach((name, index) => {
    if (fields[name] === undefined && rest[index] !== undefined) fields[name] = rest[index]
  })
  print(await request(operation, fields), fields)
}

main().catch((error) => {
  if (error.status) {
    console.error(error.message)
    process.exit(1)
  }
  console.error(error.message ?? error)
  process.exit(1)
})
