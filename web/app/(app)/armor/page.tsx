'use client'

import { useMemo } from 'react'
import Link from 'next/link'
import { useApp } from '@/lib/store'
import { creditsToDollars } from '@/lib/types'
import { money } from '@/lib/format'
import { Icon } from '@/components/Icon'
import { Page, PageHead } from '@/components/ui'
import { SpendChart } from '@/components/SpendChart'

export default function UsagePage() {
  const balance = useApp((state) => state.balance)
  const series = useApp((state) => state.series)
  const report = useApp((state) => state.report)
  const settings = useApp((state) => state.settings)
  const threads = useApp((state) => state.threads)
  const usageError = useApp((state) => state.usageError)
  const refresh = useApp((state) => state.refreshUsage)
  const toast = useApp((state) => state.toast)

  const spent = report?.totals.billedDollars ?? 0
  const remaining = balance && !balance.unlimited ? balance.remainingDollars : null
  const budget = remaining !== null ? remaining + spent : null
  const ratio = budget && budget > 0 && remaining !== null ? Math.min(1, Math.max(0, remaining / budget)) : null

  const perThread = useMemo(() => {
    if (!series) return []
    const totals = new Map<string, number>()
    for (const item of series.items) {
      const id = item.dimensions.threadId
      if (!id || id === 'private') continue
      totals.set(id, (totals.get(id) ?? 0) + item.billedDollars)
    }
    return [...totals.entries()]
      .map(([id, dollars]) => {
        const thread = threads.find((entry) => entry.id === id)
        return { id, dollars, title: thread?.title ?? id.slice(0, 10) }
      })
      .sort((a, b) => b.dollars - a.dollars)
      .slice(0, 12)
  }, [series, threads])

  const modelRows = useMemo(() => {
    const rows = (report?.models ?? []).map((entry) => ({ label: entry.label || entry.model, dollars: entry.dollars }))
    const peak = Math.max(...rows.map((row) => row.dollars), 0.01)
    return rows.sort((a, b) => b.dollars - a.dollars).slice(0, 6).map((row) => ({ ...row, share: row.dollars / peak }))
  }, [report])

  const exportCsv = () => {
    const rows = [['day', 'llm_dollars', 'vm_dollars', 'image_dollars', 'billed_dollars']]
    for (const item of series?.items ?? []) {
      rows.push([
        item.start.slice(0, 10),
        item.llmDollars.toFixed(4),
        item.vmDollars.toFixed(4),
        item.imageDollars.toFixed(4),
        item.billedDollars.toFixed(4),
      ])
    }
    const blob = new Blob([rows.map((row) => row.join(',')).join('\n')], { type: 'text/csv' })
    const url = URL.createObjectURL(blob)
    const anchor = document.createElement('a')
    anchor.href = url
    anchor.download = `capy-build-usage-${new Date().toISOString().slice(0, 10)}.csv`
    anchor.click()
    URL.revokeObjectURL(url)
    toast('good', 'Export started', 'Daily usage is downloading.')
  }

  return (
    <Page>
      <PageHead
        title="Usage"
        sub="Balance, per-thread cost and daily spend. Costs update as builds run."
        actions={
          <>
            <button className="btn" onClick={exportCsv} type="button">
              <Icon name="file" size={13} />
              Export CSV
            </button>
            <button className="btn" onClick={() => void refresh()} type="button">
              <Icon name="refresh" size={13} />
              Refresh
            </button>
          </>
        }
      />

      {usageError ? <div className="banner banner-warn">{usageError}</div> : null}

      <div className="stats">
        <div className="stat">
          <span className="stat-label">Credit left</span>
          <span className="stat-value">{balance ? (balance.unlimited ? '∞' : money(remaining)) : '—'}</span>
          <span className="stat-foot">
            {balance?.periodEnd ? `renews ${new Date(balance.periodEnd).toLocaleDateString()}` : 'no billing period'}
          </span>
        </div>
        <div className="stat">
          <span className="stat-label">Billed this window</span>
          <span className="stat-value">{money(spent)}</span>
          <span className="stat-foot">{report ? `${report.from} → ${report.to}` : 'no window yet'}</span>
        </div>
        <div className="stat">
          <span className="stat-label">Tokens in / out</span>
          <span className="stat-value">
            {report ? `${Math.round(report.tokens.inputTokens / 1000)}k / ${Math.round(report.tokens.outputTokens / 1000)}k` : '—'}
          </span>
          <span className="stat-foot">cache reads bill as model spend</span>
        </div>
        <div className="stat">
          <span className="stat-label">Tracked builds</span>
          <span className="stat-value">{threads.length}</span>
          <span className="stat-foot">across this workspace</span>
        </div>
      </div>

      <div className="two-col">
        <div className="panel">
          <div className="panel-head">
            <h2>Daily spend</h2>
            <span className="faint tiny">{series ? `${series.items.length} buckets · ${series.currency}` : 'no data'}</span>
          </div>
          <SpendChart series={series} threshold={settings.costAlertThreshold} />
        </div>
        <div className="panel">
          <div className="panel-head">
            <h2>Budget</h2>
            <span className="faint tiny">{balance?.currency ?? 'USD'}</span>
          </div>
          <div className="panel-body stack" style={{ gap: 10 }}>
            <div className="row-between">
              <span className="faint small">{ratio === null ? 'Unlimited plan' : `${Math.round(ratio * 100)}% left`}</span>
              <span className="mono small">
                {remaining !== null ? `${money(remaining)} of ${money(budget ?? 0)}` : '—'}
              </span>
            </div>
            <div className="leader-bar" style={{ height: 6 }}>
              <div className="leader-fill" style={{ width: `${Math.round((ratio ?? 1) * 100)}%` }} />
            </div>
            <div className="stack" style={{ gap: 8 }}>
              {modelRows.map((row) => (
                <div className="leader-row" key={row.label}>
                  <span className="truncate">{row.label}</span>
                  <span className="mono">{money(row.dollars)}</span>
                  <div className="leader-bar">
                    <div className="leader-fill" style={{ width: `${Math.max(4, row.share * 100)}%` }} />
                  </div>
                </div>
              ))}
              {!modelRows.length ? <span className="faint tiny">No model spend in this window.</span> : null}
            </div>
          </div>
        </div>
      </div>

      <div className="panel">
        <div className="panel-head">
          <h2>Per-thread cost</h2>
          <span className="faint tiny">this window</span>
        </div>
        <table className="table">
          <thead>
            <tr>
              <th>Build</th>
              <th className="right">Spend</th>
              <th className="right">Share</th>
            </tr>
          </thead>
          <tbody>
            {perThread.map((row) => (
              <tr key={row.id}>
                <td>
                  <Link href={`/builds/${row.id}`} className="cell-strong">
                    {row.title}
                  </Link>
                </td>
                <td className="right mono">{money(row.dollars)}</td>
                <td className="right">
                  {spent > 0 ? `${Math.round((row.dollars / spent) * 100)}%` : '—'}
                </td>
              </tr>
            ))}
            {!perThread.length ? (
              <tr>
                <td colSpan={3} className="inline-empty">
                  No per-thread spend in this window.
                </td>
              </tr>
            ) : null}
          </tbody>
        </table>
      </div>
    </Page>
  )
}
