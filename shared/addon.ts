export type AddonKind = 'tool' | 'mcp' | 'playbook' | 'automation' | 'ui'

export interface InstallStep {
  /** write copies a packaged file into the workspace, command shows the command to run, note is context. */
  kind: 'write' | 'command' | 'note'
  from?: string
  to?: string
  command?: string
  note?: string
}

export interface AddonInstall {
  steps: InstallStep[]
  /** Environment variables the add-on reads, by name. Never carry values in a manifest. */
  env?: string[]
  requires?: string[]
}

export interface ThemeSpec {
  id: string
  label: string
  base?: 'dark' | 'light'
  tokens: Record<string, string>
}

export interface PaletteCommand {
  id: string
  label: string
  keywords?: string[]
  /** Declarative action the client performs. */
  action:
    | { kind: 'navigate'; view: string }
    | { kind: 'new-build' }
    | { kind: 'toggle-theme' }
    | { kind: 'set-model'; modelId: string }
    | { kind: 'open-url'; url: string }
    | { kind: 'insert-prompt'; text: string }
}

export interface PanelWidget {
  id: string
  title: string
  slot: 'thread-sidebar' | 'sidebar-footer' | 'thread-header'
  /** Declarative widget kinds only, so a UI add-on never runs code in the client. */
  widget:
    | { kind: 'links'; links: Array<{ label: string; url: string }> }
    | { kind: 'text'; text: string }
    | { kind: 'stat'; label: string; source: 'balance' | 'thread-cost' | 'thread-status' }
    | { kind: 'prompt-palette'; prompts: Array<{ label: string; text: string }> }
}

export interface UiAddonSpec {
  theme?: ThemeSpec
  palettes?: PaletteCommand[]
  panels?: PanelWidget[]
}

export interface AddonManifest {
  name: string
  version: string
  kind: AddonKind
  description: string
  tags: string[]
  author?: string
  homepage?: string
  files: string[]
  install: AddonInstall
  ui?: UiAddonSpec
}

export interface InstalledAddon {
  slug: string
  manifest: AddonManifest
  enabled: boolean
  installedAt: string
  source: 'bundled' | 'folder'
}

export interface RegistryEntry {
  slug: string
  manifest: AddonManifest
  installed: boolean
  enabled: boolean
}

export const ADDON_KINDS: AddonKind[] = ['tool', 'mcp', 'playbook', 'automation', 'ui']

export function describeInstall(install: AddonInstall | undefined): string {
  if (!install?.steps?.length) return 'No install steps.'
  return install.steps.map((s) => s.note ?? s.command ?? s.to ?? s.kind).join(' · ')
}
