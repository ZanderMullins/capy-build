import type { ThreadStatus } from '@/lib/types'

const LABEL: Record<ThreadStatus, string> = {
  working: 'working',
  waiting: 'waiting',
  idle: 'idle',
  failed: 'failed',
  archived: 'archived',
}

export function StatusPill({ status, small = false }: { status: ThreadStatus; small?: boolean }) {
  return (
    <span className={`pill pill-${status}${small ? ' pill-small' : ''}`}>
      <span className="pill-dot" />
      {LABEL[status]}
    </span>
  )
}
