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
