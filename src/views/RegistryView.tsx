import { useMemo, useState } from 'react'
import type { AddonKind } from '@shared/addon'
import { ADDON_KINDS, describeInstall } from '@shared/addon'
import { useStore } from '../lib/store'
import { Icon } from '../components/Icon'

const KIND_LABEL: Record<AddonKind, string> = {
  tool: 'Tool',
  mcp: 'MCP server',
  playbook: 'Playbook',
  automation: 'Automation',
  ui: 'UI add-on',
}

export function RegistryView() {
  const registry = useStore((state) => state.registry)
  const installed = useStore((state) => state.installed)
  const install = useStore((state) => state.installAddon)
  const uninstall = useStore((state) => state.uninstallAddon)
  const toggle = useStore((state) => state.toggleAddon)
  const refresh = useStore((state) => state.refreshAddons)
  const [kind, setKind] = useState<AddonKind | 'all'>('all')
  const [expanded, setExpanded] = useState<string | null>(null)

  const installedBySlug = useMemo(
    () => new Map(installed.map((addon) => [addon.slug, addon])),
    [installed],
  )

  const visible = useMemo(() => {
    const list = kind === 'all' ? registry : registry.filter((entry) => entry.manifest.kind === kind)
    return [...list].sort((a, b) => Number(b.installed) - Number(a.installed))
  }, [registry, kind])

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
        <button className="ghost-button" onClick={() => void refresh()} type="button">
          <Icon name="refresh" size={15} />
          Reload registry
        </button>
      </header>

      <div className="filter-row">
        <button
          type="button"
          className={`filter${kind === 'all' ? ' filter-on' : ''}`}
          onClick={() => setKind('all')}
        >
          All ({registry.length})
        </button>
        {ADDON_KINDS.map((entryKind) => {
          const count = registry.filter((entry) => entry.manifest.kind === entryKind).length
          return (
            <button
              key={entryKind}
              type="button"
              className={`filter${kind === entryKind ? ' filter-on' : ''}`}
              onClick={() => setKind(entryKind)}
            >
              {KIND_LABEL[entryKind]} ({count})
            </button>
          )
        })}
        <span className="muted small installed-count">{installed.length} installed</span>
      </div>

      <div className="card-grid">
        {visible.map((entry) => {
          const installedAddon = installedBySlug.get(entry.slug)
          const isOpen = expanded === entry.slug
          return (
            <article key={entry.slug} className={`card${isOpen ? ' card-open' : ''}`}>
              <div className="card-head">
                <div>
                  <h3>{entry.manifest.name}</h3>
                  <div className="card-meta">
                    <span className={`kind kind-${entry.manifest.kind}`}>{KIND_LABEL[entry.manifest.kind]}</span>
                    <span className="muted small">v{entry.manifest.version}</span>
                    {entry.manifest.author ? <span className="muted small">by {entry.manifest.author}</span> : null}
                  </div>
                </div>
                <button
                  type="button"
                  className={`icon-button${isOpen ? ' icon-on' : ''}`}
                  onClick={() => setExpanded(isOpen ? null : entry.slug)}
                  aria-label="Details"
                >
                  <Icon name="chevron" size={15} />
                </button>
              </div>

              <p className="card-body">{entry.manifest.description}</p>

              <div className="tags">
                {entry.manifest.tags.map((tag) => (
                  <span key={tag} className="tag">
                    {tag}
                  </span>
                ))}
              </div>

              {isOpen ? (
                <div className="card-detail">
                  <div className="detail-line">
                    <span className="field-label">Install</span>
                    <span>{describeInstall(entry.manifest.install)}</span>
                  </div>
                  <div className="detail-line">
                    <span className="field-label">Files</span>
                    <span className="mono-list">{entry.manifest.files.join(', ') || 'manifest only'}</span>
                  </div>
                  {entry.manifest.install.env?.length ? (
                    <div className="detail-line">
                      <span className="field-label">Env</span>
                      <span className="mono-list">{entry.manifest.install.env.join(', ')}</span>
                    </div>
                  ) : null}
                  {entry.manifest.ui ? (
                    <div className="detail-line">
                      <span className="field-label">UI</span>
                      <span>
                        {[
                          entry.manifest.ui.theme ? `theme ${entry.manifest.ui.theme.label}` : null,
                          entry.manifest.ui.palettes?.length ? `${entry.manifest.ui.palettes.length} palette commands` : null,
                          entry.manifest.ui.panels?.length ? `${entry.manifest.ui.panels.length} panels` : null,
                        ]
                          .filter(Boolean)
                          .join(' · ') || 'no UI surface'}
                      </span>
                    </div>
                  ) : null}
                </div>
              ) : null}

              <div className="card-actions">
                {installedAddon ? (
                  <>
                    <button
                      className="ghost-button"
                      type="button"
                      onClick={() => void toggle(entry.slug, !installedAddon.enabled)}
                    >
                      <Icon name={installedAddon.enabled ? 'check' : 'x'} size={14} />
                      {installedAddon.enabled ? 'Enabled' : 'Disabled'}
                    </button>
                    <button className="ghost-button" type="button" onClick={() => void uninstall(entry.slug)}>
                      Remove
                    </button>
                  </>
                ) : (
                  <button className="primary-button" type="button" onClick={() => void install(entry.slug)}>
                    <Icon name="plus" size={15} />
                    Install
                  </button>
                )}
              </div>
            </article>
          )
        })}
      </div>

      {!visible.length ? <div className="list-note">No add-ons of this kind yet.</div> : null}
    </section>
  )
}
