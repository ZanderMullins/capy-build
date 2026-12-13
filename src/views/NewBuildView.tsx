import { useEffect, useMemo, useState } from 'react'
import type { MachineSize } from '@shared/types'
import { money } from '../lib/format'
import { RECIPES } from '../lib/templates'
import { useStore } from '../lib/store'
import { Icon } from '../components/Icon'

const SIZES: Array<{ id: MachineSize; label: string; hint: string }> = [
  { id: 'small', label: 'Small', hint: '1 CPU · 4 GB — bots, tools, quick scripts' },
  { id: 'medium', label: 'Medium', hint: '2 CPU · 8 GB — most web apps' },
  { id: 'large', label: 'Large', hint: '4 CPU · 16 GB — builds and test suites' },
  { id: 'ultra', label: 'Ultra', hint: '8 CPU · 32 GB — heavy toolchains' },
]

export function NewBuildView() {
  const models = useStore((state) => state.models)
  const settings = useStore((state) => state.settings)
  const createBuild = useStore((state) => state.createBuild)
  const balance = useStore((state) => state.balance)
  const [recipeId, setRecipeId] = useState(RECIPES[0].id)
  const [name, setName] = useState('')
  const [idea, setIdea] = useState('')
  const [modelId, setModelId] = useState(settings.defaultModelId ?? '')
  const [size, setSize] = useState<MachineSize>(RECIPES[0].machineSize)
  const [busy, setBusy] = useState(false)
  const projects = useStore((state) => state.projects)
  const [projectId, setProjectId] = useState('')

  useEffect(() => {
    const pick = (event: Event) => {
      const id = (event as CustomEvent<string>).detail
      const recipe = RECIPES.find((item) => item.id === id)
      if (recipe) {
        setRecipeId(recipe.id)
        setSize(recipe.machineSize)
      }
    }
    const pickProject = (event: Event) => setProjectId((event as CustomEvent<string>).detail)
    window.addEventListener('capy:pick-recipe', pick)
    window.addEventListener('capy:pick-project', pickProject)
    return () => {
      window.removeEventListener('capy:pick-recipe', pick)
      window.removeEventListener('capy:pick-project', pickProject)
    }
  }, [])

  useEffect(() => {
    if (!modelId && settings.defaultModelId) setModelId(settings.defaultModelId)
  }, [settings.defaultModelId, modelId])

  const recipe = useMemo(() => RECIPES.find((item) => item.id === recipeId) ?? RECIPES[0], [recipeId])
  const ready = name.trim().length > 1 && idea.trim().length > 10 && !busy

  const start = async () => {
    if (!ready) return
    setBusy(true)
    await createBuild({
      name: name.trim(),
      idea: idea.trim(),
      recipeId,
      modelId: modelId || null,
      machineSize: size,
      projectId: projectId || null,
    })
    setBusy(false)
  }

  return (
    <section className="page new-build">
      <header className="page-head">
        <div>
          <h1>New build</h1>
          <p className="muted">Pick a recipe, name it, and Capy starts a thread on a fresh machine with a real plan.</p>
        </div>
        {balance && !balance.unlimited && balance.remainingDollars !== null ? (
          <div className="balance-chip">
            <span className="muted small">credit left</span>
            <strong>{money(balance.remainingDollars)}</strong>
          </div>
        ) : null}
      </header>

      <div className="recipe-grid">
        {RECIPES.map((item) => (
          <button
            key={item.id}
            type="button"
            className={`recipe${item.id === recipeId ? ' recipe-on' : ''}`}
            onClick={() => {
              setRecipeId(item.id)
              setSize(item.machineSize)
            }}
          >
            <span className="recipe-glyph" style={{ color: item.accent }}>
              {item.glyph}
            </span>
            <span className="recipe-name">{item.name}</span>
            <span className="recipe-tagline">{item.tagline}</span>
          </button>
        ))}
      </div>

      <div className="form-grid">
        <label className="field field-wide">
          <span className="field-label">Build name</span>
          <input
            value={name}
            placeholder="e.g. Ledger — invoice OCR"
            onChange={(event) => setName(event.target.value)}
            spellCheck={false}
          />
        </label>

        <label className="field field-wide">
          <span className="field-label">What are you building?</span>
          <textarea
            value={idea}
            rows={4}
            placeholder="Describe the product, the users, and the first slice that should work end to end."
            onChange={(event) => setIdea(event.target.value)}
          />
        </label>

        <label className="field">
          <span className="field-label">Model</span>
          <select value={modelId} onChange={(event) => setModelId(event.target.value)}>
            <option value="">{settings.defaultModelId ? 'Account default' : 'Capy default'}</option>
            {models.map((model) => (
              <option key={model.id} value={model.id}>
                {model.name} · {model.billing}
              </option>
            ))}
          </select>
          <span className="field-hint">Capy routes this model through {settings.defaultModelId ? 'your default' : 'the platform default'}.</span>
        </label>

        <label className="field">
          <span className="field-label">Project</span>
          <select value={projectId} onChange={(event) => setProjectId(event.target.value)}>
            <option value="">No project — fresh machine</option>
            {projects.map((project) => (
              <option key={project.id} value={project.id}>
                {project.name} ({project.code})
              </option>
            ))}
          </select>
          <span className="field-hint">
            A project checks out its repositories and shares its environment variables.
          </span>
        </label>

        <div className="field">
          <span className="field-label">Machine size</span>
          <div className="size-row">
            {SIZES.map((option) => (
              <button
                key={option.id}
                type="button"
                className={`size${size === option.id ? ' size-on' : ''}`}
                onClick={() => setSize(option.id)}
                title={option.hint}
              >
                {option.label}
              </button>
            ))}
          </div>
          <span className="field-hint">{SIZES.find((option) => option.id === size)?.hint}</span>
        </div>
      </div>

      <div className="prompt-preview">
        <div className="prompt-preview-head">
          <span className="field-label">Seeded build prompt</span>
          <span className="muted small">{recipe.name} recipe</span>
        </div>
        <pre>{recipe.prompt(idea.trim() || '⟨your idea⟩', name.trim() || '⟨build name⟩').slice(0, 900)}</pre>
      </div>

      <div className="page-actions">
        <button className="primary-button" onClick={start} disabled={!ready} type="button">
          <Icon name="hammer" size={16} />
          {busy ? 'Starting…' : 'Start build'}
        </button>
        {!ready ? <span className="muted small">Name the build and describe the idea (10+ characters).</span> : null}
      </div>
    </section>
  )
}
