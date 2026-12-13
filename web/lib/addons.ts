export type AddonKind = 'tool' | 'mcp' | 'playbook' | 'automation' | 'ui'

export interface InstallStep {
  kind: 'write' | 'command' | 'note'
  from?: string
  to?: string
  command?: string
  note?: string
}

export interface AddonManifest {
  name: string
  version: string
  kind: AddonKind
  description: string
  tags: string[]
  author?: string
  homepage?: string
  repository?: string
  /** Hooks the add-on wants to receive; the host only fires these names. */
  hooks?: string[]
  /** Capabilities the add-on declares so the host can warn before enabling. */
  permissions?: Array<'network' | 'files' | 'automations' | 'reviews' | 'issues'>
  files: string[]
  install: { steps: InstallStep[]; env?: string[]; requires?: string[] }
  ui?: {
    theme?: { id: string; label: string; base?: 'dark' | 'light'; tokens: Record<string, string> }
    palettes?: Array<{ id: string; label: string; action: { kind: string; view?: string; url?: string; text?: string } }>
    panels?: Array<{ id: string; title: string; slot: string }>
  }
}

export const ADDON_KINDS: AddonKind[] = ['tool', 'mcp', 'playbook', 'automation', 'ui']

export const KIND_LABEL: Record<AddonKind, string> = {
  tool: 'Tool',
  mcp: 'MCP server',
  playbook: 'Playbook',
  automation: 'Automation',
  ui: 'UI add-on',
}
