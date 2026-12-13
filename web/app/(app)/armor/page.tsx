'use client'

import { useMemo } from 'react'
import { creditsToDollars } from '@/lib/types'
import { money, relativeTime } from '@/lib/format'
import { useApp } from '@/lib/store'
import { Icon } from '@/components/Icon'
import { SpendChart } from '@/components/SpendChart'
import { useCountUp } from '@/lib/useCountUp'

function BudgetRing({ remaining, spent, unlimited }: { remaining: number | null; spent: number; unlimited: boolean }) {
  const budget = unlimited || remaining === null ? null : remaining + spent
  const ratio = budget && budget > 0 ? Math.min(1, Math.max(0, remaining! / budget)) : 1
  const radius = 52
  const circumference = 2 * Math.PI * radius

  return (
    <div className="ring-wrap">
      <div className="ring" style={{ width: 128, height: 128 }}>
        <svg width="128" height="128" viewBox="0 0 128 128" style={{ transform: 'rotate(-90deg)' }}>
          <circle cx="64" cy="64" r={radius} fill="none" stroke="rgba(255,255,255,0.08)" strokeWidth="11" />
          <circle
            cx="64"
            cy="64"
            r={radius}
            fill="none"
            stroke="url(#ringGradient)"
            strokeWidth="11"
            strokeLinecap="round"
            strokeDasharray={`${circumference * (unlimited ? 1 : ratio)} ${circumference}`}
            style={{ transition: 'stroke-dasharray 600ms cubic-bezier(0.22,1,0.36,1)' }}
          />
          <defs>
            <linearGradient id="ringGradient" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="var(--accent)" />
              <stop offset="100%" stopColor="var(--accent-2)" />
            </linearGradient>
          </defs>
        </svg>
        <div className="ring-label">
          <span className="ring-value">{unlimited ? '∞' : `${Math.round(ratio * 100)}%`}</span>
          <span className="ring-caption">{unlimited ? 'unlimited' : 'left'}</span>
        </div>
      </div>
      <div className="muted small">
        {unlimited
          ? 'No credit limit on this plan — spend still shows in the chart.'
          : `${money(remaining)} of ${money(budget)} left this period, ${money(spent)} spent.`}
      </div>
    </div>
  )
}

export default function ArmorPage() {
  const balance = useApp((state) => state.balance)
  const series = useApp((state) => state.series)
  const report = useApp((state) => state.report)
  const settings = useApp((state) => state.settings)
  const models = useApp((state) => state.models)
  const threads = useApp((state) => state.threads)
  const usageError = useApp((state) => state.usageError)
  const refresh = useApp((state) => state.refreshUsage)
  const updateSettings = useApp((state) => state.updateSettings)
  const toast = useApp((state) => state.toast)

  const spent = report?.totals.billedDollars ?? 0
  const liveSpent = useCountUp(spent)
  const liveRemaining = useCountUp(balance?.remainingDollars ?? 0)
  const liveThreadCost = useCountUp(
    threads.reduce((sum, thread) => sum + creditsToDollars(thread.usage?.totalCredits ?? 0), 0),
  )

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
        return { id, dollars, title: thread?.title ?? id.slice(0, 10), status: thread?.status ?? null, updated: thread?.updatedAt }
      })
      .sort((a, b) => b.dollars - a.dollars)
      .slice(0, 12)
  }, [series, threads])

  const leaderboard = useMemo(() => {
    const rows = (report?.models ?? []).map((entry) => ({ label: entry.label || entry.model, dollars: entry.dollars }))
    const peak = Math.max(...rows.map((row) => row.dollars), 0.01)
    return rows.sort((a, b) => b.dollars - a.dollars).slice(0, 5).map((row) => ({ ...row, share: row.dollars / peak }))
  }, [report])

  const liveCost = useMemo(
    () => threads.reduce((sum, thread) => sum + creditsToDollars(thread.usage?.totalCredits ?? 0), 0),
    [threads],
  )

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
    <section className="page">
      <header className="page-head">
        <div>
          <h1>Token armor</h1>
          <p className="muted">Live balance, per-thread cost, daily spend, and routing hints that keep cheap work cheap.</p>
        </div>
        <div className="page-actions">
          <button className="ghost-button" onClick={exportCsv} type="button">
            <Icon name="file" size={15} />
            Export CSV
          </button>
          <button className="ghost-button" onClick={() => void refresh()} type="button">
            <Icon name="refresh" size={15} />
            Refresh
          </button>
        </div>
      </header>

      {usageError ? <div className="banner banner-warn">{usageError}</div> : null}

      <div className="stat-row">
        <div className="stat">
          <span className="stat-label">Credit left</span>
          <span className="stat-value">{balance ? (balance.unlimited ? '∞' : money(liveRemaining)) : '—'}</span>
          <span className="stat-foot muted small">
            {balance?.periodEnd ? `renews ${new Date(balance.periodEnd).toLocaleDateString()}` : 'no billing period'}
          </span>
        </div>
        <div className="stat">
          <span className="stat-label">Billed this window</span>
          <span className="stat-value">{money(liveSpent)}</span>
          <span className="stat-foot muted small">{report ? `${report.from} → ${report.to}` : 'no window yet'}</span>
        </div>
        <div className="stat">
          <span className="stat-label">Tokens in / out</span>
          <span className="stat-value">
            {report
              ? `${Math.round(report.tokens.inputTokens / 1000)}k / ${Math.round(report.tokens.outputTokens / 1000)}k`
              : '—'}
          </span>
          <span className="stat-foot muted small">cache reads count toward model spend</span>
        </div>
        <div className="stat">
          <span className="stat-label">Live thread cost</span>
          <span className="stat-value">{money(liveThreadCost)}</span>
          <span className="stat-foot muted small">{threads.length} builds tracked</span>
        </div>
      </div>

      <div className="two-col">
        <div className="panel">
          <div className="panel-head">
            <h2>Daily spend</h2>
            <span className="muted small">{series ? `${series.items.length} buckets · ${series.currency}` : 'no data'}</span>
          </div>
          <SpendChart series={series} threshold={settings.costAlertThreshold} />
        </div>
        <div className="panel">
          <div className="panel-head">
            <h2>Budget</h2>
            <span className="muted small">{balance?.currency ?? 'USD'}</span>
          </div>
          <BudgetRing remaining={balance?.remainingDollars ?? null} spent={spent} unlimited={balance?.unlimited ?? false} />
          <div className="leader">
            {leaderboard.map((row) => (
              <div className="leader-row" key={row.label}>
                <span>{row.label}</span>
                <span className="mono-cost">{money(row.dollars)}</span>
                <div className="leader-bar">
                  <div className="leader-fill" style={{ width: `${Math.max(4, row.share * 100)}%` }} />
                </div>
              </div>
            ))}
            {!leaderboard.length ? <span className="muted small">No model spend in this window.</span> : null}
          </div>
        </div>
      </div>

      <div className="two-col">
        <div className="panel">
          <div className="panel-head">
            <h2>Per-thread cost</h2>
            <span className="muted small">this window</span>
          </div>
          {perThread.length ? (
            <table className="table">
              <thead>
                <tr>
                  <th>Build</th>
                  <th>Status</th>
                  <th className="right">Spend</th>
                </tr>
              </thead>
              <tbody>
                {perThread.map((row) => (
                  <tr key={row.id}>
                    <td>
                      <span className="table-title">{row.title}</span>
                      <span className="muted small block">{row.updated ? relativeTime(row.updated) : '—'}</span>
                    </td>
                    <td className="muted small">{row.status ?? '—'}</td>
                    <td className="right mono-cost">{money(row.dollars)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          ) : (
            <div className="list-note">No per-thread spend in this window.</div>
          )}
        </div>

        <div className="panel">
          <div className="panel-head">
            <h2>Routing hints</h2>
            <span className="muted small">mechanical subtasks</span>
          </div>
          <p className="panel-body muted small">
            Send formatting, renames, boilerplate, and fixtures to the cheap model. Keep the strong model for design and
            debugging.
          </p>
          <label className="field">
            <span className="field-label">Cheap model for mechanical work</span>
            <select
              value={settings.mechanicalModelId ?? ''}
              onChange={(event) => updateSettings({ mechanicalModelId: event.target.value || null })}
            >
              <option value="">Not set</option>
              {models.map((model) => (
                <option key={model.id} value={model.id}>
                  {model.name}
                </option>
              ))}
            </select>
          </label>
          <label className="field">
            <span className="field-label">Alert me when a build passes</span>
            <div className="inline-field">
              <span className="prefix">$</span>
              <input
                type="number"
                min={0}
                step={0.5}
                value={settings.costAlertThreshold}
                onChange={(event) => updateSettings({ costAlertThreshold: Number(event.target.value) || 0 })}
              />
            </div>
            <span className="field-hint">A toast fires once per build when its spend crosses this line.</span>
          </label>
        </div>
      </div>
    </section>
  )
}
