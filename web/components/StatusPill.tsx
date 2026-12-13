import type { ThreadStatus } from '@/lib/types'

const LABEL: Record<ThreadStatus, string> = {
  working: 'Working',
  waiting: 'Waiting',
  idle: 'Idle',
  failed: 'Failed',
  archived: 'Archived',
}

export function StatusPill({ status, showLabel = true }: { status: ThreadStatus; showLabel?: boolean }) {
  return (
    <span className={`status status-${status}`} title={LABEL[status]}>
      <span className="dot" />
      {showLabel ? LABEL[status] : <span className="sr-only">{LABEL[status]}</span>}
    </span>
  )
}

export function statusLabel(status: ThreadStatus): string {
  return LABEL[status]
}
