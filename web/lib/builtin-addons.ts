import type { AddonManifest } from './addons'

/**
 * The add-ons that ship in the box. Each one is a manifest plus a set of install
 * steps the host can render; anything that touches the platform goes through the
 * documented API, never a private hook.
 */
export const BUILTIN_ADDONS: AddonManifest[] = [
  {
    name: 'pr-babysitter',
    version: '1.0.0',
    kind: 'automation',
    description: 'Re-reviews a pull request whenever new commits land, and posts a digest of open findings.',
    tags: ['reviews', 'github', 'automation'],
    author: 'Capy Build',
    files: [],
    hooks: ['schedule.tick'],
    install: {
      steps: [
        { kind: 'note', note: 'Create the automation once per repository; it polls head SHAs and only spends credits on new pushes.' },
        { kind: 'command', command: 'capy-build automations create --project <project> --name "PR babysitter" --prompt "<prompt>" --schedule "*/10 * * * *"' },
      ],
      env: ['GITHUB_TOKEN'],
      requires: ['reviews'],
    },
    ui: {
      palettes: [
        { id: 'start', label: 'Babysit a pull request', action: { kind: 'prompt', text: 'Review {{repo}}#{{number}} and re-check the previous findings.' } },
      ],
    },
  },
  {
    name: 'nightly-triage',
    version: '1.0.0',
    kind: 'automation',
    description: 'Sorts new issues every night: sets state, priority and labels from the text of the report.',
    tags: ['issues', 'automation', 'triage'],
    author: 'Capy Build',
    files: [],
    hooks: ['schedule.tick'],
    install: {
      steps: [
        { kind: 'note', note: 'Run it on a schedule so issues are triaged before the team wakes up.' },
        { kind: 'command', command: 'capy-build automations create --project <project> --name "Nightly triage" --prompt "<prompt>" --schedule "0 2 * * *"' },
      ],
      requires: ['issues'],
    },
  },
  {
    name: 'spend-guard',
    version: '1.0.0',
    kind: 'tool',
    description: 'Warns before a build crosses a credit budget, and can interrupt the thread when it does.',
    tags: ['usage', 'safety'],
    author: 'Capy Build',
    files: [],
    hooks: ['message.sent'],
    install: {
      steps: [{ kind: 'note', note: 'Set the daily budget in settings; the add-on reads the usage series and compares against it.' }],
      env: ['CAPY_BUDGET_DOLLARS'],
    },
    ui: {
      palettes: [
        { id: 'report', label: 'Show today’s spend', action: { kind: 'link', url: '/armor' } },
      ],
    },
  },
  {
    name: 'mcp-bridge',
    version: '1.0.0',
    kind: 'mcp',
    description: 'Registers a local MCP server so Capy threads can call your own tools.',
    tags: ['mcp', 'tools', 'local'],
    author: 'Capy Build',
    files: ['mcp/servers.json'],
    install: {
      steps: [
        { kind: 'write', from: 'templates/mcp-bridge/servers.json', to: 'mcp/servers.json' },
        { kind: 'note', note: 'Point the `command` at whatever MCP server you already run; Capy Build only supplies the config.' },
      ],
      requires: ['mcp'],
    },
  },
  {
    name: 'issue-sync',
    version: '1.0.0',
    kind: 'automation',
    description: 'Mirrors Capy issues into GitHub issues and keeps both sides in step.',
    tags: ['issues', 'github', 'sync'],
    author: 'Capy Build',
    files: [],
    install: {
      steps: [{ kind: 'note', note: 'Needs a project with a linked repository and a token that can write issues.' }],
      env: ['GITHUB_TOKEN'],
      requires: ['issues', 'projects'],
    },
  },
  {
    name: 'sunset-theme',
    version: '1.0.0',
    kind: 'ui',
    description: 'A warm, high-contrast theme tuned for long sessions by the river.',
    tags: ['theme', 'appearance'],
    author: 'Capy Build',
    files: [],
    install: { steps: [{ kind: 'note', note: 'Applies through Appearance; nothing is written to disk.' }] },
    ui: {
      theme: {
        id: 'sunset',
        label: 'Sunset riverbank',
        base: 'light',
        tokens: {
          bg: '#fdf4e2',
          panel: '#fffaf0',
          text: '#3a2415',
          muted: '#7a5c40',
          accent: '#4f7a3a',
          'accent-2': '#b07f4c',
        },
      },
    },
  },
]
