'use client'

import { useEffect, useState } from 'react'
import { useApp } from '@/lib/store'
import { api } from '@/lib/api'
import { creditsToDollars } from '@/lib/types'
import { money } from '@/lib/format'
import { Icon } from '@/components/Icon'
import { EmptyState, Page, PageHead } from '@/components/ui'
import { RowSkeleton } from '@/components/Skeleton'

export default function MachinesPage() {
  const threads = useApp((state) => state.threads)
  const balance = useApp((state) => state.balance)
  const [docks, setDocks] = useState<Array<Record<string, unknown>> | null>(null)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    api.docks
      .list()
      .then((body) => setDocks(body.items ?? []))
      .catch(() => {
        setDocks([])
        setError('This key cannot read organization docks.')
      })
  }, [])

  const running = threads.filter((thread) => thread.status === 'working' && !thread.archived)
  const runningCost = running.reduce((sum, thread) => sum + creditsToDollars(thread.usage?.totalCredits ?? 0), 0)

  return (
    <Page>
      <PageHead
        title="Machines"
        sub="Cloud machines and paired docks. A thread placed on your own dock never leaves your network."
        actions={
          <a className="btn" href="https://docs.capy.ai" target="_blank" rel="noreferrer">
            <Icon name="external" size={13} />
            Dock docs
          </a>
        }
      />

      <div className="stats">
        <div className="stat">
          <span className="stat-label">Busy now</span>
          <span className="stat-value">{running.length}</span>
          <span className="stat-foot">threads holding a machine</span>
        </div>
        <div className="stat">
          <span className="stat-label">Spend on machines</span>
          <span className="stat-value">{money(runningCost)}</span>
          <span className="stat-foot">across running threads</span>
        </div>
        <div className="stat">
          <span className="stat-label">Credit left</span>
          <span className="stat-value">
            {balance && !balance.unlimited && balance.remainingDollars !== null ? money(balance.remainingDollars) : '∞'}
          </span>
          <span className="stat-foot">machine time bills against it</span>
        </div>
      </div>

      {error ? <div className="banner banner-warn">{error}</div> : null}

      <div className="list">
        <div className="list-head">
          <span style={{ flex: 1 }}>Machine</span>
          <span style={{ width: 120 }}>Pool</span>
          <span style={{ width: 120 }}>Capabilities</span>
          <span style={{ width: 86 }}>State</span>
        </div>
        {docks === null ? <RowSkeleton rows={3} /> : null}
        {docks?.map((dock, index) => (
          <div className="list-row" key={String(dock.id ?? index)} style={{ cursor: 'default' }}>
            <span className="build-avatar">
              <Icon name="server" size={11} />
            </span>
            <span className="list-main">
              <span className="list-title">
                {String(dock.name ?? dock.label ?? 'dock')}
              </span>
              <span className="list-sub mono">{String(dock.id ?? '')}</span>
            </span>
            <span className="tiny faint truncate" style={{ width: 120 }}>
              {String(dock.pool_name ?? '—')}
            </span>
            <span className="tiny faint" style={{ width: 120 }}>
              {dock.supports_snapshots ? 'snapshots' : 'no snapshots'}
            </span>
            <span style={{ width: 86 }}>
              <span className={`chip ${dock.online ? 'chip-good' : ''}`}>
                <span className={`dot ${dock.online ? 'dot-good' : ''}`} />
                {dock.online ? 'online' : 'offline'}
              </span>
            </span>
          </div>
        ))}
        {docks && !docks.length ? (
          <EmptyState
            title="No docks paired"
            body="Pair a computer with the Capy dock and it shows up here, ready to run builds on your own hardware."
            icon="server"
            action={
              <a className="btn btn-primary" href="https://docs.capy.ai" target="_blank" rel="noreferrer">
                <Icon name="external" size={13} />
                How to pair a dock
              </a>
            }
          />
        ) : null}
      </div>

      <p className="faint tiny" style={{ marginTop: 12 }}>
        Cloud machines are chosen per build from the machine list in the chat bar. Docks are read from the organization
        and cannot be changed from this client yet.
      </p>
    </Page>
  )
}
