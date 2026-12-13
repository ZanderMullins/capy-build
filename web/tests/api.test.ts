import { describe, expect, it } from 'vitest'
import { OPERATIONS, OPERATION_INDEX } from '../lib/generated/ops'
import { createOps } from '../lib/ops'
import { createTransport } from '../lib/transport'
import { ApiError } from '../lib/errors'

/** A fake platform that records what the client asked for. */
function recorder(responses: Record<string, unknown> = {}) {
  const calls: Array<{ path: string; init: RequestInit }> = []
  const transport = createTransport(async (path, init) => {
    calls.push({ path, init })
    const key = `${init.method} ${path.split('?')[0]}`
    const hit = responses[key] ?? responses[path.split('?')[0]]
    if (hit instanceof Response) return hit
    return new Response(JSON.stringify(hit ?? { ok: true }), {
      status: 200,
      headers: { 'content-type': 'application/json' },
    })
  })
  return { calls, ops: createOps(transport) }
}

describe('generated operation table', () => {
  it('names every operation uniquely', () => {
    const ids = OPERATIONS.map((operation) => operation.id)
    expect(new Set(ids).size).toBe(ids.length)
  })

  it('indexes every operation', () => {
    for (const operation of OPERATIONS) expect(OPERATION_INDEX[operation.id]).toBeTruthy()
  })

  it('covers the platform surface', () => {
    expect(OPERATIONS.length).toBeGreaterThanOrEqual(120)
    for (const id of ['threads.list', 'messages.send', 'automations.trigger', 'issues.relate', 'reviews.round']) {
      expect(OPERATION_INDEX[id], `missing ${id}`).toBeTruthy()
    }
  })
})

describe('ops client', () => {
  it('substitutes path parameters', async () => {
    const { calls, ops } = recorder()
    await ops.threads.get({ threadId: 'jam_1' })
    expect(calls[0].path).toBe('/threads/jam_1')
    expect(calls[0].init.method).toBe('GET')
  })

  it('encodes path parameters that need escaping', async () => {
    const { calls, ops } = recorder()
    await ops.issues.get({ code: 'FAN 1/2' })
    expect(calls[0].path).toBe('/issues/FAN%201%2F2')
  })

  it('serialises query parameters and skips empty ones', async () => {
    const { calls, ops } = recorder()
    await ops.threads.list({ limit: 5, cursor: undefined, projectId: 'p1' })
    expect(calls[0].path).toBe('/threads?projectId=p1&limit=5')
  })

  it('sends a JSON body from flat arguments', async () => {
    const { calls, ops } = recorder()
    await ops.reviews.updateFindingStatuses({ repo: 'z/c', prNumber: 7, updates: [] })
    const body = JSON.parse(String(calls[0].init.body))
    expect(body).toEqual({ repo: 'z/c', prNumber: 7, updates: [] })
    expect((calls[0].init.headers as Record<string, string>)['Content-Type']).toBe('application/json')
  })

  it('prefers an explicit body', async () => {
    const { calls, ops } = recorder()
    await ops.messages.send({ threadId: 't1', body: { text: 'hi', delivery: 'queue' } })
    expect(JSON.parse(String(calls[0].init.body))).toEqual({ text: 'hi', delivery: 'queue' })
  })

  it('rejects a call whose path parameter is missing', async () => {
    const { ops } = recorder()
    await expect(ops.threads.get({})).rejects.toThrow(/threadId/)
  })
})

describe('transport', () => {
  it('retries 5xx responses with backoff and then succeeds', async () => {
    let attempts = 0
    const transport = createTransport(async () => {
      attempts += 1
      if (attempts < 3) return new Response('nope', { status: 503 })
      return new Response(JSON.stringify({ ok: true }), { status: 200 })
    }, { baseDelay: 1 })
    await expect(transport('/models')).resolves.toEqual({ ok: true })
    expect(attempts).toBe(3)
  })

  it('does not retry mutations', async () => {
    let attempts = 0
    const transport = createTransport(async () => {
      attempts += 1
      return new Response('nope', { status: 503 })
    }, { baseDelay: 1 })
    await expect(transport('/threads', { method: 'POST', body: {} })).rejects.toBeInstanceOf(ApiError)
    expect(attempts).toBe(1)
  })

  it('normalises platform errors', async () => {
    const transport = createTransport(async () =>
      new Response(JSON.stringify({ _tag: 'capy/Unauthorized', message: 'bad key' }), { status: 401 }),
    )
    await expect(transport('/models')).rejects.toMatchObject({
      name: 'ApiError',
      status: 401,
      tag: 'capy/Unauthorized',
      message: 'bad key',
    })
  })

  it('returns undefined for empty bodies', async () => {
    const transport = createTransport(async () => new Response(null, { status: 204 }))
    await expect(transport('/threads/pin', { method: 'POST' })).resolves.toBeUndefined()
  })
})
