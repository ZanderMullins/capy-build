'use client'

import { useRouter } from 'next/navigation'
import { useApp } from '@/lib/store'
import { PageHeader } from '@/components/PageHeader'
import { Icon } from '@/components/Icon'

export default function ModelsPage() {
  const models = useApp((state) => state.models)
  const settings = useApp((state) => state.settings)
  const updateSettings = useApp((state) => state.updateSettings)
  const router = useRouter()

  return (
    <section className="page">
      <PageHeader
        face="scientist"
        title="Models"
        subtitle="Every model this key can route to. Pick a default, or hand a single message to a different one."
      />

      <div className="addon-list">
        {models.map((model) => (
          <div className="model-row" key={model.id}>
            <div className="model-main">
              <strong>{model.name}</strong>
              <span className="muted small">{model.billing}</span>
            </div>
            <div className="model-chips">
              {model.reasoningModes?.length ? (
                <span className="tag">{model.reasoningModes.join(' · ')}</span>
              ) : null}
              {model.fast ? <span className="tag">fast</span> : null}
              {model.pro ? <span className="tag">pro</span> : null}
              {settings.defaultModelId === model.id ? <span className="tag tag-on">default</span> : null}
            </div>
            <div className="model-actions">
              <button className="ghost-button" type="button" onClick={() => updateSettings({ defaultModelId: model.id })}>
                <Icon name="check" size={14} />
                Default
              </button>
              <button
                className="ghost-button"
                type="button"
                onClick={() => {
                  window.dispatchEvent(new CustomEvent('capy:pick-model', { detail: model.id }))
                  router.push('/home')
                }}
              >
                <Icon name="hammer" size={14} />
                Build with it
              </button>
            </div>
          </div>
        ))}
        {!models.length ? <div className="list-note">No models returned for this key.</div> : null}
      </div>
    </section>
  )
}
