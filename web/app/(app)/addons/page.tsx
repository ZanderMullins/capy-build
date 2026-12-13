'use client'

import { useMemo, useState } from 'react'
import { useApp } from '@/lib/store'
import { Icon } from '@/components/Icon'
import { Page, PageHead, SearchBox, Segmented } from '@/components/ui'
import { ADDON_KINDS, KIND_LABEL, type AddonKind } from '@/lib/addons'

export default function AddonsPage() {
  const registry = useApp((state) => state.registry)
  const installed = useApp((state) => state.installed)
  const install = useApp((state) => state.installAddon)
  const load = useApp((state) => state.loadRegistry)
  const [kind, setKind] = useState<AddonKind | 'all'>('all')
  const [query, setQuery] = useState('')

  const visible = useMemo(() => {
    const needle = query.trim().toLowerCase()
    return [...registry]
      .filter((entry) => (kind === 'all' ? true : entry.kind === kind))
      .filter((entry) => !needle || entry.name.toLowerCase().includes(needle) || entry.description.toLowerCase().includes(needle))
      .sort((a, b) => Number(installed.includes(b.name)) - Number(installed.includes(a.name)))
  }, [registry, kind, installed, query])

  return (
    <Page>
      <PageHead
        title="Add-ons"
        sub="Tools, MCP servers, playbooks, automations and UI skins. Each entry is a folder with a capy-addon.json manifest."
        actions={
          <button className="btn" onClick={() => void load()} type="button">
            <Icon name="refresh" size={13} />
            Reload registry
          </button>
        }
      />

      <div className="toolbar">
        <Segmented
          label="Add-on kind"
          value={kind}
          onChange={setKind}
          options={[
            { id: 'all' as const, label: 'All', count: registry.length },
            ...ADDON_KINDS.map((entry) => ({
              id: entry,
              label: KIND_LABEL[entry],
              count: registry.filter((item) => item.kind === entry).length,
            })),
          ]}
        />
        <SearchBox value={query} onChange={setQuery} placeholder="Search add-ons" />
        <span className="toolbar-spacer" />
        <span className="faint tiny">{installed.length} installed</span>
      </div>

      <div className="cards">
        {visible.map((addon) => {
          const isInstalled = installed.includes(addon.name)
          return (
            <article className="card" key={addon.name}>
              <div className="card-head">
                <div className="stack" style={{ gap: 2 }}>
                  <h3>{addon.name}</h3>
                  <div className="card-meta">
                    <span className="tag">{addon.kind}</span>
                    <span className="mono">{addon.version}</span>
                  </div>
                </div>
                {isInstalled ? (
                  <span className="chip chip-good">
                    <Icon name="check" size={11} />
                    installed
                  </span>
                ) : null}
              </div>
              <p className="card-body">{addon.description}</p>
              {addon.tags?.length ? (
                <div className="tags">
                  {addon.tags.slice(0, 5).map((tag) => (
                    <span className="tag" key={tag}>
                      {tag}
                    </span>
                  ))}
                </div>
              ) : null}
              <div className="card-actions">
                <button className={isInstalled ? 'btn btn-sm' : 'btn btn-sm btn-primary'} type="button" onClick={() => install(addon.name)}>
                  <Icon name={isInstalled ? 'x' : 'plus'} size={12} />
                  {isInstalled ? 'Remove' : 'Install'}
                </button>
              </div>
            </article>
          )
        })}
      </div>

      {!visible.length ? <div className="inline-empty">No add-ons match this filter.</div> : null}
    </Page>
  )
}
