'use client'

/**
 * Add-on runtime: manifests, an install registry, and the hooks they subscribe to.
 * Add-ons cannot reach the network directly; they ask the host to run a named
 * action, and the host decides whether that action is allowed.
 */

import type { AddonManifest } from './addons'

const KEY = 'capy-build:addons'

export type HookName = 'thread.created' | 'message.sent' | 'issue.opened' | 'build.failed' | 'schedule.tick'

export interface AddonAction {
  id: string
  label: string
  kind: 'prompt' | 'link' | 'command'
  run: string
}

export interface AddonRecord {
  manifest: AddonManifest
  enabled: boolean
  installedAt: string
  source: 'builtin' | 'user'
  settings: Record<string, unknown>
}

export interface AddonEvent {
  hook: HookName
  payload: Record<string, unknown>
  at: string
}

type Listener = (records: AddonRecord[]) => void

const listeners = new Set<Listener>()

function readState(): Record<string, { enabled: boolean; installedAt: string; settings: Record<string, unknown> }> {
  if (typeof window === 'undefined') return {}
  try {
    return JSON.parse(window.localStorage.getItem(KEY) ?? '{}')
  } catch {
    return {}
  }
}

function writeState(state: ReturnType<typeof readState>) {
  if (typeof window === 'undefined') return
  window.localStorage.setItem(KEY, JSON.stringify(state))
}

export function validateManifest(input: unknown): { ok: true; manifest: AddonManifest } | { ok: false; errors: string[] } {
  const errors: string[] = []
  const manifest = input as Partial<AddonManifest>
  if (!manifest || typeof manifest !== 'object') return { ok: false, errors: ['manifest must be an object'] }
  if (!manifest.name || !/^[a-z0-9][a-z0-9-]{1,48}$/.test(manifest.name)) errors.push('name must be kebab-case')
  if (!manifest.version || !/^\d+\.\d+\.\d+/.test(manifest.version)) errors.push('version must be semver')
  if (!manifest.description || manifest.description.length < 10) errors.push('description is too short')
  if (!Array.isArray(manifest.tags)) errors.push('tags must be an array')
  if (!manifest.install || !Array.isArray(manifest.install.steps)) errors.push('install.steps must be an array')
  for (const step of manifest.install?.steps ?? []) {
    if (!['write', 'command', 'note'].includes(step.kind)) errors.push(`unknown install step ${step.kind}`)
    if (step.kind === 'write' && (!step.from || !step.to)) errors.push('write steps need from and to')
    if (step.kind === 'command' && !step.command) errors.push('command steps need a command')
  }
  if (errors.length) return { ok: false, errors }
  return { ok: true, manifest: manifest as AddonManifest }
}

export class AddonRegistry {
  private builtins: AddonManifest[]

  constructor(builtins: AddonManifest[] = []) {
    this.builtins = builtins
  }

  list(): AddonRecord[] {
    const state = readState()
    const records: AddonRecord[] = this.builtins.map((manifest) => {
      const saved = state[manifest.name]
      return {
        manifest,
        enabled: saved?.enabled ?? true,
        installedAt: saved?.installedAt ?? new Date(0).toISOString(),
        source: 'builtin' as const,
        settings: saved?.settings ?? {},
      }
    })
    for (const [name, saved] of Object.entries(state)) {
      if (records.some((record) => record.manifest.name === name)) continue
      const stored = (saved as { manifest?: AddonManifest }).manifest
      if (!stored) continue
      records.push({
        manifest: stored,
        enabled: saved.enabled,
        installedAt: saved.installedAt,
        source: 'user' as const,
        settings: saved.settings ?? {},
      })
    }
    return records.sort((a, b) => a.manifest.name.localeCompare(b.manifest.name))
  }

  get(name: string): AddonRecord | undefined {
    return this.list().find((record) => record.manifest.name === name)
  }

  install(manifest: AddonManifest, options: { enabled?: boolean } = {}): AddonRecord {
    const state = readState()
    state[manifest.name] = {
      enabled: options.enabled ?? true,
      installedAt: new Date().toISOString(),
      settings: state[manifest.name]?.settings ?? {},
      ...({ manifest } as object),
    } as (typeof state)[string]
    writeState(state)
    this.emit()
    return this.get(manifest.name) as AddonRecord
  }

  uninstall(name: string) {
    const state = readState()
    delete state[name]
    writeState(state)
    this.emit()
  }

  setEnabled(name: string, enabled: boolean) {
    const state = readState()
    const record = this.get(name)
    if (!record) return
    state[name] = {
      enabled,
      installedAt: record.installedAt,
      settings: record.settings,
      ...(record.source === 'user' ? ({ manifest: record.manifest } as object) : {}),
    } as (typeof state)[string]
    writeState(state)
    this.emit()
  }

  configure(name: string, settings: Record<string, unknown>) {
    const record = this.get(name)
    if (!record) return
    const state = readState()
    state[name] = {
      enabled: record.enabled,
      installedAt: record.installedAt,
      settings: { ...record.settings, ...settings },
      ...(record.source === 'user' ? ({ manifest: record.manifest } as object) : {}),
    } as (typeof state)[string]
    writeState(state)
    this.emit()
  }

  enabled(): AddonRecord[] {
    return this.list().filter((record) => record.enabled)
  }

  /** Add-on surface: extra commands the host can offer in the palette. */
  actions(): Array<AddonAction & { addon: string }> {
    const actions: Array<AddonAction & { addon: string }> = []
    for (const record of this.enabled()) {
      const palettes = record.manifest.ui?.palettes ?? []
      for (const palette of palettes) {
        actions.push({
          id: `${record.manifest.name}:${palette.id}`,
          addon: record.manifest.name,
          label: palette.label,
          kind: (palette.action.kind as AddonAction['kind']) ?? 'prompt',
          run: palette.action.text ?? palette.action.url ?? palette.action.view ?? '',
        })
      }
    }
    return actions
  }

  /** Theme tokens contributed by enabled UI add-ons. */
  themes(): Array<{ id: string; label: string; base?: 'dark' | 'light'; tokens: Record<string, string> }> {
    return this.enabled().flatMap((record) => record.manifest.ui?.theme ?? [])
  }

  hooks(name: HookName): AddonRecord[] {
    return this.enabled().filter((record) => (record.manifest as AddonManifest & { hooks?: HookName[] }).hooks?.includes(name))
  }

  subscribe(listener: Listener) {
    listeners.add(listener)
    return () => listeners.delete(listener)
  }

  private emit() {
    const records = this.list()
    for (const listener of listeners) listener(records)
  }
}

export const dispatchHook = (event: AddonEvent) => {
  if (typeof window === 'undefined') return
  window.dispatchEvent(new CustomEvent('capy:hook', { detail: event }))
}
