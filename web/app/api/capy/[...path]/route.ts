import { NextResponse } from 'next/server'
import { readSession } from '@/lib/session'

export const dynamic = 'force-dynamic'

async function forward(request: Request, path: string[], method: string) {
  const session = await readSession()
  if (!session) return NextResponse.json({ error: 'Not signed in.' }, { status: 401 })

  const url = new URL(request.url)
  const target = `${session.baseUrl}/${path.join('/')}${url.search}`
  const headers: Record<string, string> = {
    Authorization: `Bearer ${session.apiKey}`,
    Accept: 'application/json',
  }

  let body: string | undefined
  if (method !== 'GET' && method !== 'DELETE') {
    body = await request.text()
    if (body) headers['Content-Type'] = 'application/json'
  }

  const response = await fetch(target, { method, headers, body, cache: 'no-store' })
  const text = await response.text()
  return new NextResponse(text || null, {
    status: response.status,
    headers: { 'Content-Type': response.headers.get('content-type') ?? 'application/json' },
  })
}

export async function GET(request: Request, context: { params: Promise<{ path: string[] }> }) {
  const { path } = await context.params
  return forward(request, path, 'GET')
}

export async function POST(request: Request, context: { params: Promise<{ path: string[] }> }) {
  const { path } = await context.params
  return forward(request, path, 'POST')
}

export async function PATCH(request: Request, context: { params: Promise<{ path: string[] }> }) {
  const { path } = await context.params
  return forward(request, path, 'PATCH')
}

export async function PUT(request: Request, context: { params: Promise<{ path: string[] }> }) {
  const { path } = await context.params
  return forward(request, path, 'PUT')
}

export async function DELETE(request: Request, context: { params: Promise<{ path: string[] }> }) {
  const { path } = await context.params
  return forward(request, path, 'DELETE')
}
