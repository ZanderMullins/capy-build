'use client'

import { useMemo, useState } from 'react'
import { ADDON_KINDS, KIND_LABEL, type AddonKind } from '@/lib/addons'
import { useApp } from '@/lib/store'
import { Icon } from '@/components/Icon'

export default function AddonsPage() {
  const registry = useApp((state) => state.registry)
  const installed = useApp((state) => state.installed)
  const install = useApp((state) => state.installAddon)
  const load = useApp((state) => state.loadRegistry)
  const [kind, setKind] = useState<AddonKind | 'all'>('all')
  const [expanded, setExpanded] = useState<string | null>(null)

  const visible = useMemo(() => {
    const list = kind === 'all' ? registry : registry.filter((entry) => entry.kind === kind)
    return [...list].sort((a, b) => Number(installed.includes(b.name)) - Number(installed.includes(a.name)))
  }, [registry, kind, installed])

  return (
    <section className="page">
      <header className="page-head">
        <div>
          <h1>Add-ons</h1>
          <p className="muted">
            Tools, MCP servers, playbooks, automations, and UI skins. Every entry is a folder with a{' '}
            <code>capy-addon.json</code> manifest.
          </p>
        </div>
        <button className="ghost-button" onClick={() => void load()} type="button">
          <Icon name="refresh" size={15} />
          Reload registry
        </button>
      </header>

      <div className="filter-row">
        <button type="button" className={`filter${kind === 'all' ? ' filter-on' : ''}`} onClick={() => setKind('all')}>
          All ({registry.length})
        </button>
        {ADDON_KINDS.map((entryKind) => (
          <button
            key={entryKind}
            type="button"
            className={`filter${kind === entryKind ? ' filter-on' : ''}`}
            onClick={() => setKind(entryKind)}
          >
            {KIND_LABEL[entryKind]} ({registry.filter((entry) => entry.kind === entryKind).length})
          </button>
        ))}
        <span className="muted small installed-count">{installed.length} installed</span>
      </div>

      <div className="card-grid">
        {visible.map((addon) => {
          const isInstalled = installed.includes(addon.name)
          const isOpen = expanded === addon.name
          return (
            <article key={addon.name} className={`card${isOpen ? ' card-open' : ''}`}>
              <div className="card-head">
                <div>
                  <h3>{addon.name}</h3>
                  <div className="card-meta">
                    <span className={`kind kind-${addon.kind}`}>{KIND_LABEL[addon.kind]}</span>
                    <span className="muted small">v{addon.version}</span>
                    {addon.author ? <span className="muted small">by {addon.author}</span> : null}
                  </div>
                </div>
                <button
                  type="button"
                  className={`icon-button${isOpen ? ' icon-on' : ''}`}
                  onClick={() => setExpanded(isOpen ? null : addon.name)}
                  aria-label="Details"
                >
                  <Icon name="chevron" size={15} />
                </button>
              </div>

              <p className="card-body">{addon.description}</p>

              <div className="tags">
                {addon.tags.map((tag) => (
                  <span key={tag} className="tag">
                    {tag}
                  </span>
                ))}
              </div>

              {isOpen ? (
                <div className="card-detail">
                  <div className="detail-line">
                    <span className="field-label">Install</span>
                    <span>
                      {addon.install?.steps?.map((step) => step.note ?? step.command ?? step.to ?? step.kind).join(' · ') ||
                        'manifest only'}
                    </span>
                  </div>
                  <div className="detail-line">
                    <span className="field-label">Files</span>
                    <span className="mono-list">{addon.files.join(', ') || 'manifest only'}</span>
                  </div>
                  {addon.install?.env?.length ? (
                    <div className="detail-line">
                      <span className="field-label">Env</span>
                      <span className="mono-list">{addon.install.env.join(', ')}</span>
                    </div>
                  ) : null}
                </div>
              ) : null}

              <div className="card-actions">
                <button className={isInstalled ? 'ghost-button' : 'primary-button'} type="button" onClick={() => install(addon.name)}>
                  <Icon name={isInstalled ? 'check' : 'plus'} size={15} />
                  {isInstalled ? 'Installed' : 'Install'}
                </button>
              </div>
            </article>
          )
        })}
      </div>
    </section>
  )
}
