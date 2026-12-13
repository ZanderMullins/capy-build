import { cookies } from 'next/headers'
import { createCipheriv, createDecipheriv, createHash, randomBytes } from 'node:crypto'

/**
 * The Capy API key never reaches the browser. It lives in an AES-256-GCM
 * encrypted, httpOnly cookie; the browser only ever talks to this app's proxy.
 */
const COOKIE = 'capy_session'
const SECRET = process.env.CAPY_BUILD_SECRET ?? 'capy-build-dev-secret-change-me'

function key(): Buffer {
  return createHash('sha256').update(SECRET).digest()
}

export interface Session {
  apiKey: string
  baseUrl: string
  hint: string
}

export function seal(session: Session): string {
  const iv = randomBytes(12)
  const cipher = createCipheriv('aes-256-gcm', key(), iv)
  const payload = Buffer.from(JSON.stringify(session), 'utf8')
  const encrypted = Buffer.concat([cipher.update(payload), cipher.final()])
  const tag = cipher.getAuthTag()
  return Buffer.concat([iv, tag, encrypted]).toString('base64url')
}

export function unseal(token: string | undefined): Session | null {
  if (!token) return null
  try {
    const raw = Buffer.from(token, 'base64url')
    const iv = raw.subarray(0, 12)
    const tag = raw.subarray(12, 28)
    const encrypted = raw.subarray(28)
    const decipher = createDecipheriv('aes-256-gcm', key(), iv)
    decipher.setAuthTag(tag)
    const plain = Buffer.concat([decipher.update(encrypted), decipher.final()])
    return JSON.parse(plain.toString('utf8')) as Session
  } catch {
    return null
  }
}

export async function readSession(): Promise<Session | null> {
  const store = await cookies()
  return unseal(store.get(COOKIE)?.value)
}

export async function writeSession(session: Session): Promise<void> {
  const store = await cookies()
  store.set(COOKIE, seal(session), {
    httpOnly: true,
    sameSite: 'lax',
    // Set CAPY_COOKIE_SECURE=true when serving over HTTPS.
    secure: process.env.CAPY_COOKIE_SECURE === 'true',
    path: '/',
    maxAge: 60 * 60 * 24 * 30,
  })
}

export async function clearSession(): Promise<void> {
  const store = await cookies()
  store.delete(COOKIE)
}

export const DEFAULT_BASE_URL = process.env.CAPY_API_BASE ?? 'https://api.capy.ai/api/v1'
