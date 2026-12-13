import { NextResponse } from 'next/server'
import { writeSession } from '@/lib/session'

export const dynamic = 'force-dynamic'

/**
 * A public preview can carry its own demo workspace so anyone opening the URL
 * sees a populated app instead of an empty sign-in. It is only mounted when the
 * server runs with CAPY_DEMO=1 and it talks to a local stand-in API through the
 * existing same-origin proxy, so no key and no real account is involved.
 */
const enabled = () => process.env.CAPY_DEMO === '1'

export async function GET() {
  return NextResponse.json({ enabled: enabled(), api: enabled() ? process.env.CAPY_DEMO_API ?? null : null })
}

export async function POST() {
  if (!enabled()) return NextResponse.json({ error: 'No demo workspace on this deployment.' }, { status: 404 })
  const baseUrl = process.env.CAPY_DEMO_API ?? 'http://127.0.0.1:8787/api/v1'
  await writeSession({ apiKey: 'demo_key', baseUrl, hint: 'demo' })
  return NextResponse.json({ authenticated: true, hint: 'demo', baseUrl: 'demo' })
}
