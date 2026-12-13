'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { useApp } from '@/lib/store'
import { Icon } from '@/components/Icon'
import { Page, PageHead, SearchBox } from '@/components/ui'

export default function ModelsPage() {
  const models = useApp((state) => state.models)
  const settings = useApp((state) => state.settings)
  const updateSettings = useApp((state) => state.updateSettings)
  const [query, setQuery] = useState('')
  const router = useRouter()

  const visible = models.filter(
    (model) => !query.trim() || model.name.toLowerCase().includes(query.trim().toLowerCase()),
  )

  return (
    <Page>
      <PageHead
        title="Models"
        sub="Every model this key can route to. Pick a default, or hand a single message to a different one."
        actions={
          <label className="row tiny faint" style={{ gap: 6 }}>
            Default
            <select
              className="select input-sm"
              value={settings.defaultModelId ?? ''}
              onChange={(event) => updateSettings({ defaultModelId: event.target.value || null })}
            >
              <option value="">Account default</option>
              {models.map((model) => (
                <option key={model.id} value={model.id}>
                  {model.name}
                </option>
              ))}
            </select>
          </label>
        }
      />

      <div className="toolbar">
        <SearchBox value={query} onChange={setQuery} placeholder="Search models" />
        <span className="toolbar-spacer" />
        <span className="faint tiny">{models.length} available</span>
      </div>

      <div className="panel">
        {visible.map((model) => (
          <div className="model-row" key={model.id}>
            <div className="model-main">
              <strong>
                {model.name}
                {settings.defaultModelId === model.id ? <span className="chip chip-accent" style={{ marginLeft: 8 }}>default</span> : null}
              </strong>
              <span className="faint tiny mono">{model.id}</span>
            </div>
            <div className="row" style={{ gap: 4 }}>
              {model.reasoningModes?.length ? (
                <span className="tag">reasoning {model.reasoningModes.join(' · ')}</span>
              ) : null}
              {model.fast ? <span className="tag">fast</span> : null}
              {model.pro ? <span className="tag">pro</span> : null}
              <span className="tag">{model.billing}</span>
            </div>
            <div className="model-actions">
              <button className="btn btn-sm" type="button" onClick={() => updateSettings({ defaultModelId: model.id })}>
                <Icon name="check" size={12} />
                Make default
              </button>
              <button
                className="btn btn-sm"
                type="button"
                onClick={() => {
                  window.dispatchEvent(new CustomEvent('capy:pick-model', { detail: model.id }))
                  router.push('/home')
                }}
              >
                <Icon name="hammer" size={12} />
                Build with it
              </button>
            </div>
          </div>
        ))}
        {!visible.length ? <div className="inline-empty">No model matches “{query}”.</div> : null}
      </div>
    </Page>
  )
}
