import { ApiError } from './errors'

export { ApiError }

export type JsonInit = {
  method?: string
  body?: unknown
  headers?: Record<string, string>
  signal?: AbortSignal
  /** Skip the shared retry ladder, for calls that mutate remote state irreversibly. */
  retry?: boolean
}

export type JsonTransport = <T = unknown>(path: string, init?: JsonInit) => Promise<T>

const RETRY_STATUS = new Set([408, 425, 429, 500, 502, 503, 504])
const MAX_RETRIES = 3
const BASE_DELAY = 220

const sleep = (ms: number, signal?: AbortSignal) =>
  new Promise<void>((resolve, reject) => {
    if (signal?.aborted) {
      reject(new DOMException('Aborted', 'AbortError'))
      return
    }
    const timer = setTimeout(() => {
      signal?.removeEventListener('abort', onAbort)
      resolve()
    }, ms)
    function onAbort() {
      clearTimeout(timer)
      reject(new DOMException('Aborted', 'AbortError'))
    }
    signal?.addEventListener('abort', onAbort, { once: true })
  })

export async function parseError(response: Response): Promise<ApiError> {
  let tag = `capy/Http${response.status}`
  let message = response.statusText || `Request failed (${response.status})`
  let details: unknown
  try {
    const body = (await response.json()) as { _tag?: string; message?: string; error?: string; issues?: unknown }
    if (body?._tag) tag = body._tag
    message = body?.message ?? body?.error ?? message
    details = body?.issues ?? body
  } catch {
    /* body was not JSON */
  }
  return new ApiError(response.status, tag, message, details)
}

/** Wraps a raw fetch-shaped function with JSON encoding, retries and error normalization. */
export function createTransport(
  sender: (path: string, init: RequestInit) => Promise<Response>,
  options: { retries?: number; baseDelay?: number } = {},
): JsonTransport {
  const retries = options.retries ?? MAX_RETRIES
  const baseDelay = options.baseDelay ?? BASE_DELAY

  return async function transport<T>(path: string, init: JsonInit = {}): Promise<T> {
    const method = (init.method ?? 'GET').toUpperCase()
    const headers: Record<string, string> = { ...(init.headers ?? {}) }
    let body: string | undefined
    if (init.body !== undefined && init.body !== null) {
      if (typeof init.body === 'string' || init.body instanceof FormData) {
        body = init.body as string
        if (typeof body === 'string' && !headers['Content-Type']) headers['Content-Type'] = 'application/json'
      } else {
        body = JSON.stringify(init.body)
        headers['Content-Type'] = 'application/json'
      }
    }

    const safeToRetry = init.retry ?? method === 'GET'
    let attempt = 0
    for (;;) {
      let response: Response
      try {
        response = await sender(path, { method, headers, body, signal: init.signal })
      } catch (cause) {
        if ((cause as Error)?.name === 'AbortError') throw cause
        if (safeToRetry && attempt < retries) {
          await sleep(baseDelay * 2 ** attempt, init.signal)
          attempt += 1
          continue
        }
        throw new ApiError(0, 'capy/Network', (cause as Error)?.message ?? 'Network request failed')
      }

      if (!response.ok) {
        if (safeToRetry && RETRY_STATUS.has(response.status) && attempt < retries) {
          const retryAfter = Number(response.headers.get('retry-after'))
          await sleep(Number.isFinite(retryAfter) && retryAfter > 0 ? retryAfter * 1000 : baseDelay * 2 ** attempt, init.signal)
          attempt += 1
          continue
        }
        throw await parseError(response)
      }

      if (response.status === 204) return undefined as T
      const text = await response.text()
      if (!text) return undefined as T
      try {
        return JSON.parse(text) as T
      } catch {
        return text as unknown as T
      }
    }
  }
}

/** Browser transport: same-origin proxy in hosted mode, localStorage engine in local mode. */
export const browserTransport: JsonTransport = async <T,>(path: string, init: JsonInit = {}) => {
  const { isLocal, localFetch } = await import('./local')
  const request: RequestInit = {
    method: init.method ?? 'GET',
    headers: init.headers,
    body: init.body as BodyInit | undefined,
    signal: init.signal,
  }
  if (isLocal()) {
    const local = createTransport((p, i) => localFetch(p, i))
    return local<T>(path, init)
  }
  const remote = createTransport((p, i) => fetch(`/api/capy${p}`, i))
  return remote<T>(path, init)
}

/** Server/CLI transport: talks straight to the platform with a bearer token. */
export function httpTransport(baseUrl: string, token: string, options: { retries?: number } = {}): JsonTransport {
  const root = baseUrl.replace(/\/$/, '')
  return createTransport((path, init) => {
    const headers = new Headers(init.headers)
    headers.set('Authorization', `Bearer ${token}`)
    headers.set('Accept', 'application/json')
    headers.set('User-Agent', 'capy-build/0.2 (+https://github.com/ZanderMullins/capy-build)')
    return fetch(`${root}${path}`, { ...init, headers })
  }, options)
}
