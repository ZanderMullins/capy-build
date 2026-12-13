import { readSession } from '@/lib/session'

export const dynamic = 'force-dynamic'

/** Proxies the Capy SSE stream so the browser can use EventSource without a header. */
export async function GET(request: Request, context: { params: Promise<{ threadId: string }> }) {
  const { threadId } = await context.params
  const session = await readSession()
  if (!session) return new Response('Not signed in', { status: 401 })

  const url = new URL(request.url)
  const after = url.searchParams.get('after') ?? request.headers.get('last-event-id')
  const upstream = await fetch(
    `${session.baseUrl}/threads/${threadId}/stream${after ? `?after=${encodeURIComponent(after)}` : ''}`,
    {
      headers: {
        Authorization: `Bearer ${session.apiKey}`,
        Accept: 'text/event-stream',
      },
      cache: 'no-store',
    },
  )

  if (!upstream.ok || !upstream.body) {
    return new Response('Stream unavailable', { status: upstream.status })
  }

  return new Response(upstream.body, {
    headers: {
      'Content-Type': 'text/event-stream',
      'Cache-Control': 'no-cache, no-transform',
      Connection: 'keep-alive',
      'X-Accel-Buffering': 'no',
    },
  })
}
