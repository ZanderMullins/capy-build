'use client'

import { useState } from 'react'
import { useApp } from '@/lib/store'
import { Icon } from '@/components/Icon'
import { Page, PageHead } from '@/components/ui'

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
  const [touched, setTouched] = useState(false)

  const findings: any[] = round?.findings ?? round?.review?.findings ?? []
  const repoValid = /^[\w.-]+\/[\w.-]+$/.test(repo.trim())
  const prValid = /^\d+$/.test(pr.trim())
  const ready = repoValid && prValid

  const run = async () => {
    setTouched(true)
    if (!ready) return
    setBusy(true)
    await start({ repo: repo.trim(), prNumber: Number(pr), effort })
    setBusy(false)
  }

  return (
    <Page>
      <PageHead
        title="Reviews"
        sub="A Capy review reads the diff, verifies claims, and reports findings with severity and a fix."
      />

      {error ? <div className="banner banner-warn">{error}</div> : null}

      <div className="panel">
        <div className="panel-head">
          <h2>Start a review</h2>
          <span className="faint tiny">repo · pull request</span>
        </div>
        <div className="form-grid">
          <label className="field">
            <span className="field-label">Repository</span>
            <input
              className="input"
              value={repo}
              onChange={(event) => setRepo(event.target.value)}
              placeholder="owner/repo"
              spellCheck={false}
              aria-invalid={Boolean(touched && !repoValid)}
            />
            {touched && !repoValid ? <span className="field-error">Use owner/repo.</span> : null}
          </label>
          <label className="field">
            <span className="field-label">Pull request</span>
            <input
              className="input"
              value={pr}
              onChange={(event) => setPr(event.target.value)}
              placeholder="42"
              inputMode="numeric"
              aria-invalid={Boolean(touched && !prValid)}
            />
            {touched && !prValid ? <span className="field-error">Pull request numbers only.</span> : null}
          </label>
          <label className="field">
            <span className="field-label">Effort</span>
            <select className="select" value={effort} onChange={(event) => setEffort(event.target.value)}>
              {EFFORTS.map((value) => (
                <option key={value} value={value}>
                  {value}
                </option>
              ))}
            </select>
          </label>
        </div>
        <div className="form-actions">
          <button className="btn btn-primary" onClick={run} disabled={busy} type="button">
            <Icon name="shield" size={14} />
            {busy ? 'Reviewing…' : 'Start review'}
          </button>
          {!ready && touched ? <span className="faint tiny">Fill both fields to start.</span> : null}
        </div>
      </div>

      {round ? (
        <div className="panel">
          <div className="panel-head">
            <h2>
              {round.repo ?? repo}#{round.prNumber ?? pr}
            </h2>
            <span className="chip">
              <span className={`dot${round.status === 'running' ? ' dot-live dot-pulse' : ' dot-good'}`} />
              {round.status ?? 'pending'}
            </span>
            {round.headSha ? <span className="chip chip-mono">head {String(round.headSha).slice(0, 7)}</span> : null}
          </div>
          <div className="list" style={{ border: 0, borderRadius: 0, background: 'transparent' }}>
            {findings.map((finding) => (
              <div className="list-row" key={finding.id} style={{ cursor: 'default' }}>
                <span
                  className={`chip ${finding.severity === 'high' ? 'chip-bad' : finding.severity === 'medium' ? 'chip-warn' : ''}`}
                  style={{ width: 62, justifyContent: 'center' }}
                >
                  {finding.severity ?? 'note'}
                </span>
                <span className="list-main">
                  <span className="list-title">{finding.summary}</span>
                  {finding.file ? <span className="list-sub mono">{finding.file}</span> : null}
                </span>
                <span className="chip">{finding.status ?? 'open'}</span>
                <span className="row" style={{ gap: 2 }}>
                  <button className="btn-icon" title="Mark resolved" type="button" onClick={() => void triage(finding.id, 'resolved')}>
                    <Icon name="check" size={13} />
                  </button>
                  <button className="btn-icon" title="Mark irrelevant" type="button" onClick={() => void triage(finding.id, 'irrelevant')}>
                    <Icon name="x" size={13} />
                  </button>
                </span>
              </div>
            ))}
            {!findings.length ? (
              <div className="inline-empty">
                {round.status === 'running' || round.status === 'pending' ? 'Reading the diff…' : 'No findings.'}
              </div>
            ) : null}
          </div>
        </div>
      ) : null}
    </Page>
  )
}
