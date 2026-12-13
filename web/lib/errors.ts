export class ApiError extends Error {
  readonly status: number
  readonly tag: string
  readonly details?: unknown

  constructor(status: number, tag: string, message: string, details?: unknown) {
    super(message)
    this.name = 'ApiError'
    this.status = status
    this.tag = tag
    this.details = details
  }

  get retryable(): boolean {
    return this.status === 0 || [408, 425, 429, 500, 502, 503, 504].includes(this.status)
  }

  get unauthorized(): boolean {
    return this.status === 401 || this.tag === 'capy/Unauthorized'
  }
}

export class OfflineError extends Error {
  constructor(message = 'You are offline. This action is queued until the connection returns.') {
    super(message)
    this.name = 'OfflineError'
  }
}
