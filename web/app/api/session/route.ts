import { NextResponse } from 'next/server'
import { DEFAULT_BASE_URL, clearSession, readSession, writeSession } from '@/lib/session'

export async function GET() {
  const session = await readSession()
  return NextResponse.json({
    authenticated: Boolean(session),
    hint: session?.hint ?? null,
    baseUrl: session?.baseUrl ?? DEFAULT_BASE_URL,
  })
}

export async function POST(request: Request) {
  const body = (await request.json()) as { apiKey?: string; baseUrl?: string }
  const apiKey = body.apiKey?.trim()
  const baseUrl = (body.baseUrl?.trim() || DEFAULT_BASE_URL).replace(/\/+$/, '')
  if (!apiKey) return NextResponse.json({ error: 'An API key is required.' }, { status: 400 })

  const probe = await fetch(`${baseUrl}/usage/balance`, {
    headers: { Authorization: `Bearer ${apiKey}`, Accept: 'application/json' },
  })
  if (!probe.ok) {
    const message = probe.status === 401 ? 'That key was rejected by the Capy API.' : `The Capy API answered ${probe.status}.`
    return NextResponse.json({ error: message }, { status: probe.status === 401 ? 401 : 502 })
  }

  await writeSession({ apiKey, baseUrl, hint: apiKey.slice(-4) })
  return NextResponse.json({ authenticated: true, hint: apiKey.slice(-4), baseUrl })
}

export async function DELETE() {
  await clearSession()
  return NextResponse.json({ authenticated: false })
}
