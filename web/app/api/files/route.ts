import { NextResponse } from 'next/server'
import { readSession } from '@/lib/session'

export const dynamic = 'force-dynamic'

/**
 * File uploads stay server-side: the browser posts bytes here, this route asks
 * Capy for presigned targets and PUTs to them. The API key never leaves the
 * server, and the browser never talks to storage directly.
 */
export async function POST(request: Request) {
  const session = await readSession()
  if (!session) return NextResponse.json({ error: 'Not signed in.' }, { status: 401 })

  const form = await request.formData()
  const files = form.getAll('file').filter((entry): entry is File => entry instanceof File)
  if (!files.length) return NextResponse.json({ error: 'No files.' }, { status: 400 })

  const describe = files.map((file) => ({
    name: file.name,
    mediaType: file.type || 'application/octet-stream',
    sizeBytes: file.size,
  }))

  const targetsResponse = await fetch(`${session.baseUrl}/files`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${session.apiKey}`,
      'Content-Type': 'application/json',
      Accept: 'application/json',
    },
    body: JSON.stringify({ files: describe }),
  })

  if (!targetsResponse.ok) {
    return NextResponse.json({ error: `Capy refused the upload (${targetsResponse.status}).` }, { status: 502 })
  }

  const { targets } = (await targetsResponse.json()) as {
    targets: Array<{ fileId: string; url: string }>
  }

  const uploaded: Array<{ fileId: string; name: string }> = []
  for (const [index, file] of files.entries()) {
    const target = targets[index]
    if (!target) continue
    const bytes = Buffer.from(await file.arrayBuffer())
    const put = await fetch(target.url, {
      method: 'PUT',
      headers: {
        'Content-Type': describe[index].mediaType,
        'Content-Length': String(bytes.byteLength),
      },
      body: new Uint8Array(bytes),
    })
    if (!put.ok) {
      return NextResponse.json({ error: `Upload of ${file.name} failed (${put.status}).` }, { status: 502 })
    }
    uploaded.push({ fileId: target.fileId, name: file.name })
  }

  return NextResponse.json({ files: uploaded })
}
