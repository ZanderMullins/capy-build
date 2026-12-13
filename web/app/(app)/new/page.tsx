'use client'

import { useEffect, useMemo, useState } from 'react'
import { useRouter } from 'next/navigation'
import { RECIPES } from '@/lib/templates'
import { useApp } from '@/lib/store'
import { money } from '@/lib/format'
import type { MachineSize } from '@/lib/types'
import { Icon } from '@/components/Icon'
import { Page, PageHead } from '@/components/ui'

const SIZES: Array<{ id: MachineSize; label: string; hint: string }> = [
  { id: 'small', label: 'Small', hint: '1 CPU · 4 GB — bots, tools, quick scripts' },
  { id: 'medium', label: 'Medium', hint: '2 CPU · 8 GB — most web apps' },
  { id: 'large', label: 'Large', hint: '4 CPU · 16 GB — builds and test suites' },
  { id: 'ultra', label: 'Ultra', hint: '8 CPU · 32 GB — heavy toolchains' },
]

export default function NewBuildPage() {
  const router = useRouter()
  const models = useApp((state) => state.models)
  const projects = useApp((state) => state.projects)
  const settings = useApp((state) => state.settings)
  const balance = useApp((state) => state.balance)
  const createBuild = useApp((state) => state.createBuild)
  const [recipeId, setRecipeId] = useState(RECIPES[0].id)
  const [name, setName] = useState('')
  const [idea, setIdea] = useState('')
  const [modelId, setModelId] = useState('')
  const [size, setSize] = useState<MachineSize>(RECIPES[0].machineSize)
  const [projectId, setProjectId] = useState('')
  const [busy, setBusy] = useState(false)
  const [touched, setTouched] = useState<{ name?: boolean; idea?: boolean }>({})

  useEffect(() => {
    if (!modelId && settings.defaultModelId) setModelId(settings.defaultModelId)
  }, [settings.defaultModelId, modelId])

  useEffect(() => {
    const pick = (event: Event) => {
      const recipe = RECIPES.find((entry) => entry.id === (event as CustomEvent<string>).detail)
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

  const recipe = useMemo(() => RECIPES.find((entry) => entry.id === recipeId) ?? RECIPES[0], [recipeId])
  const nameError = name.trim().length < 2 ? 'Give the build a name (2+ characters).' : null
  const ideaError = idea.trim().length < 15 ? 'Describe the idea in a sentence or two (15+ characters).' : null
  const ready = !nameError && !ideaError && !busy

  const start = async () => {
    setTouched({ name: true, idea: true })
    if (!ready) return
    setBusy(true)
    const id = await createBuild({
      name: name.trim(),
      idea: idea.trim(),
      recipeId,
      modelId: modelId || null,
      machineSize: size,
      projectId: projectId || null,
    })
    setBusy(false)
    if (id) router.push(`/builds/${id}`)
  }

  return (
    <Page>
      <PageHead
        title="New build"
        sub="Pick a recipe, name it, and Capy starts a thread on a fresh machine with a real plan."
        meta={
          balance && !balance.unlimited && balance.remainingDollars !== null ? (
            <span className="chip">{money(balance.remainingDollars)} credit left</span>
          ) : null
        }
        actions={
          <button className="btn btn-primary" onClick={start} disabled={busy} type="button">
            <Icon name="hammer" size={14} />
            {busy ? 'Starting…' : 'Start build'}
          </button>
        }
      />

      <div className="panel" style={{ marginBottom: 12 }}>
        <div className="panel-head">
          <h2>Recipe</h2>
          <span className="muted tiny">Seeds the working agreement and machine size</span>
        </div>
        <div style={{ padding: 12 }}>
          <div className="recipes">
            {RECIPES.map((item) => (
              <button
                key={item.id}
                type="button"
                className="recipe"
                aria-pressed={item.id === recipeId}
                onClick={() => {
                  setRecipeId(item.id)
                  setSize(item.machineSize)
                }}
              >
                <span className="recipe-glyph">{item.glyph}</span>
                <span className="recipe-text">
                  <span className="recipe-name">{item.name}</span>
                  <span className="recipe-tag">{item.tagline}</span>
                </span>
              </button>
            ))}
          </div>
        </div>
      </div>

      <div className="panel">
        <div className="panel-head">
          <h2>Details</h2>
        </div>
        <div className="form-grid">
          <label className="field field-wide">
            <span className="field-label">Build name</span>
            <input
              className="input"
              value={name}
              placeholder="e.g. Ledger — invoice OCR"
              aria-invalid={Boolean(touched.name && nameError)}
              onBlur={() => setTouched((current) => ({ ...current, name: true }))}
              onChange={(event) => setName(event.target.value)}
            />
            {touched.name && nameError ? <span className="field-error">{nameError}</span> : null}
          </label>

          <label className="field field-wide">
            <span className="field-label">What are you building?</span>
            <textarea
              className="textarea"
              rows={4}
              value={idea}
              placeholder="Describe the product, the users, and the first slice that should work end to end."
              aria-invalid={Boolean(touched.idea && ideaError)}
              onBlur={() => setTouched((current) => ({ ...current, idea: true }))}
              onChange={(event) => setIdea(event.target.value)}
            />
            {touched.idea && ideaError ? <span className="field-error">{ideaError}</span> : null}
          </label>

          <label className="field">
            <span className="field-label">Model</span>
            <select className="select" value={modelId} onChange={(event) => setModelId(event.target.value)}>
              <option value="">{settings.defaultModelId ? 'Account default' : 'Capy default'}</option>
              {models.map((model) => (
                <option key={model.id} value={model.id}>
                  {model.name} · {model.billing}
                </option>
              ))}
            </select>
          </label>

          <label className="field">
            <span className="field-label">Project</span>
            <select className="select" value={projectId} onChange={(event) => setProjectId(event.target.value)}>
              <option value="">No project — fresh machine</option>
              {projects.map((project) => (
                <option key={project.id} value={project.id}>
                  {project.name} ({project.code})
                </option>
              ))}
            </select>
          </label>

          <div className="field field-wide">
            <span className="field-label">Machine size</span>
            <div className="seg" role="group" aria-label="Machine size">
              {SIZES.map((option) => (
                <button key={option.id} type="button" aria-pressed={size === option.id} onClick={() => setSize(option.id)}>
                  {option.label}
                </button>
              ))}
            </div>
            <span className="field-hint">{SIZES.find((option) => option.id === size)?.hint}</span>
          </div>
        </div>
        <div className="prompt-preview" style={{ margin: 16 }}>
          <div className="row-between" style={{ marginBottom: 6 }}>
            <span className="field-label">Seeded prompt</span>
            <span className="faint tiny">{recipe.name} recipe</span>
          </div>
          <pre>{recipe.prompt(idea.trim() || '⟨your idea⟩', name.trim() || '⟨build name⟩').slice(0, 900)}</pre>
        </div>
      </div>
    </Page>
  )
}
