'use client'

import { useState } from 'react'
import { useApp } from '@/lib/store'
import { Icon } from '@/components/Icon'

const EFFORTS = ['none', 'low', 'medium', 'high', 'xhigh'] as const

export default function ReviewsPage() {
  const round = useApp((state) => state.reviewRound)
  const error = useApp((state) => state.reviewError)
  const start = useApp((state) => state.startReview)
  const triage = useApp((state) => state.triageFinding)
  const [repo, setRepo] = useState('')
  const [pr, setPr] = useState('')
  const [effort, setEffort] = useState<string>('medium')
  const [busy, setBusy] = useState(false)

  const findings: any[] = round?.findings ?? round?.review?.findings ?? []

  const run = async () => {
    if (!repo.trim() || !pr.trim()) return
    setBusy(true)
    await start({ repo: repo.trim(), prNumber: Number(pr), effort })
    setBusy(false)
  }

  return (
    <section className="page">
      <header className="page-head">
        <div>
          <h1>Reviews</h1>
          <p className="muted">
            A Capy review reads the diff, verifies claims, and reports findings with severity and a fix.
          </p>
        </div>
      </header>

      {error ? <div className="banner banner-warn">{error}</div> : null}

      <div className="panel">
        <div className="panel-head">
          <h2>Start a review</h2>
          <span className="muted small">repo · pull request</span>
        </div>
        <div className="form-grid">
          <label className="field">
            <span className="field-label">Repository</span>
            <input value={repo} onChange={(event) => setRepo(event.target.value)} placeholder="owner/repo" spellCheck={false} />
          </label>
          <label className="field">
            <span className="field-label">Pull request</span>
            <input value={pr} onChange={(event) => setPr(event.target.value)} placeholder="42" inputMode="numeric" />
          </label>
          <label className="field">
            <span className="field-label">Effort</span>
            <select value={effort} onChange={(event) => setEffort(event.target.value)}>
              {EFFORTS.map((value) => (
                <option key={value} value={value}>
                  {value}
                </option>
              ))}
            </select>
          </label>
        </div>
        <div className="page-actions">
          <button className="primary-button" onClick={run} disabled={busy || !repo.trim() || !pr.trim()} type="button">
            <Icon name="shield" size={15} />
            {busy ? 'Reviewing…' : 'Start review'}
          </button>
        </div>
      </div>

      {round ? (
        <div className="panel">
          <div className="panel-head">
            <h2>
              {round.repo ?? repo}#{round.prNumber ?? pr}
            </h2>
            <span className="chip">
              <span className={`pill-dot${round.status === 'running' ? ' pulse' : ''}`} />
              {round.status ?? 'pending'}
            </span>
          </div>
          {round.headSha ? <p className="muted small mono-list">head {String(round.headSha).slice(0, 10)}</p> : null}

          <div className="addon-list">
            {findings.map((finding) => (
              <div className="issue-row" key={finding.id}>
                <span className={`kind kind-${finding.severity === 'high' ? 'ui' : finding.severity === 'medium' ? 'playbook' : 'tool'}`}>
                  {finding.severity ?? 'note'}
                </span>
                <span>
                  {finding.summary}
                  {finding.file ? <span className="muted small"> · {finding.file}</span> : null}
                </span>
                <span className="issue-state">{finding.status ?? 'open'}</span>
                <span className="finding-actions">
                  <button
                    type="button"
                    className="icon-button"
                    title="Mark resolved"
                    onClick={() => void triage(finding.id, 'resolved')}
                  >
                    <Icon name="check" size={13} />
                  </button>
                  <button
                    type="button"
                    className="icon-button"
                    title="Mark irrelevant"
                    onClick={() => void triage(finding.id, 'irrelevant')}
                  >
                    <Icon name="x" size={13} />
                  </button>
                </span>
              </div>
            ))}
            {!findings.length ? (
              <div className="list-note">
                <p>{round.status === 'running' || round.status === 'pending' ? 'Reading the diff…' : 'No findings.'}</p>
              </div>
            ) : null}
          </div>
        </div>
      ) : null}
    </section>
  )
}
