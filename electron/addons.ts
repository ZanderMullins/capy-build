import { app } from 'electron'
import { cpSync, existsSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import type { AddonManifest, InstalledAddon, RegistryEntry } from '../shared/addon'

interface AddonState {
  [slug: string]: { enabled: boolean; installedAt: string }
}

/**
 * The add-on system is a folder convention: every add-on is a directory with a
 * capy-addon.json manifest. Bundled ones ship in registry/, installed ones are
 * copied into the user's data directory so they survive app updates.
 */
export class AddonManager {
  private state: AddonState | null = null

  private bundledRoot(): string {
    return join(app.getAppPath(), 'registry')
  }

  private installedRoot(): string {
    return join(app.getPath('userData'), 'addons')
  }

  private statePath(): string {
    return join(app.getPath('userData'), 'addons-state.json')
  }

  private load(): AddonState {
    if (this.state) return this.state
    try {
      this.state = JSON.parse(readFileSync(this.statePath(), 'utf8')) as AddonState
    } catch {
      this.state = {}
    }
    return this.state
  }

  private save(): void {
    writeFileSync(this.statePath(), JSON.stringify(this.load(), null, 2), 'utf8')
  }

  private readManifest(dir: string): AddonManifest | null {
    const file = join(dir, 'capy-addon.json')
    if (!existsSync(file)) return null
    try {
      const raw = JSON.parse(readFileSync(file, 'utf8')) as Partial<AddonManifest>
      if (!raw.name || !raw.version || !raw.kind || !raw.description) return null
      return {
        files: [],
        tags: [],
        install: { steps: [] },
        ...raw,
      } as AddonManifest
    } catch {
      return null
    }
  }

  registry(): RegistryEntry[] {
    const root = this.bundledRoot()
    if (!existsSync(root)) return []
    const state = this.load()
    return readdirSync(root)
      .filter((slug) => !slug.startsWith('.'))
      .flatMap((slug) => {
        const manifest = this.readManifest(join(root, slug))
        if (!manifest) return []
        return [{ slug, manifest, installed: Boolean(state[slug]), enabled: state[slug]?.enabled ?? false }]
      })
      .sort((a, b) => a.manifest.kind.localeCompare(b.manifest.kind) || a.manifest.name.localeCompare(b.manifest.name))
  }

  installed(): InstalledAddon[] {
    const root = this.installedRoot()
    if (!existsSync(root)) return []
    const state = this.load()
    return readdirSync(root)
      .flatMap((slug) => {
        const manifest = this.readManifest(join(root, slug))
        if (!manifest) return []
        return [
          {
            slug,
            manifest,
            enabled: state[slug]?.enabled ?? true,
            installedAt: state[slug]?.installedAt ?? new Date(0).toISOString(),
            source: 'bundled' as const,
          },
        ]
      })
      .sort((a, b) => a.manifest.name.localeCompare(b.manifest.name))
  }

  install(slug: string): RegistryEntry {
    const from = join(this.bundledRoot(), slug)
    const manifest = this.readManifest(from)
    if (!manifest) throw new Error(`No add-on named "${slug}" in the registry.`)
    const to = join(this.installedRoot(), slug)
    mkdirSync(this.installedRoot(), { recursive: true })
    cpSync(from, to, { recursive: true })
    const state = this.load()
    state[slug] = { enabled: true, installedAt: new Date().toISOString() }
    this.save()
    return { slug, manifest, installed: true, enabled: true }
  }

  uninstall(slug: string): void {
    rmSync(join(this.installedRoot(), slug), { recursive: true, force: true })
    const state = this.load()
    delete state[slug]
    this.save()
  }

  setEnabled(slug: string, enabled: boolean): void {
    const state = this.load()
    const entry = state[slug]
    if (!entry) throw new Error(`"${slug}" is not installed.`)
    state[slug] = { ...entry, enabled }
    this.save()
  }

  /** Enabled UI add-ons, in install order: their themes, palettes, and panels skin the client. */
  uiAddons(): AddonManifest[] {
    return this.installed()
      .filter((addon) => addon.enabled && addon.manifest.kind === 'ui')
      .map((addon) => addon.manifest)
  }
}
