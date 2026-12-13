'use client'

import { use } from 'react'
import { ThreadView } from '@/components/ThreadView'

export default function BuildDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params)
  return <ThreadView threadId={id} />
}
