import type { MachineSize } from '@shared/types'

export interface Recipe {
  id: string
  name: string
  tagline: string
  glyph: string
  machineSize: MachineSize
  accent: string
  prompt: (idea: string, name: string) => string
}

const header = (name: string, idea: string, stack: string) => `# Build: ${name}

## Goal
${idea}

## Stack
${stack}

## Working agreement
- Work on this machine and keep the build runnable at every step.
- Commit as you reach milestones; open a pull request when the first slice works end to end.
- Verify before reporting: run the build and the tests, and paste the real output.
- Ask me before anything destructive, irreversible, or spend-bearing.`

export const RECIPES: Recipe[] = [
  {
    id: 'web-app',
    name: 'Web app',
    tagline: 'Product surface with auth, data, and a deployable build',
    glyph: '◈',
    machineSize: 'medium',
    accent: 'var(--accent)',
    prompt: (idea, name) =>
      `${header(name, idea, 'Vite + React + TypeScript, a typed API layer, and a production build that runs with one command.')}

## First slice
1. Scaffold the app and get it running locally.
2. Build the core screen with real state, not placeholders.
3. Add the tests that protect the behaviour you shipped.
4. Tell me the URL and how to run it.`,
  },
  {
    id: 'bot',
    name: 'Bot',
    tagline: 'Always-on responder wired to a chat surface',
    glyph: '◎',
    machineSize: 'small',
    accent: 'var(--accent-2)',
    prompt: (idea, name) =>
      `${header(name, idea, 'A small service with a webhook endpoint, a queue-safe handler, and structured logs.')}

## First slice
1. Scaffold the service and a local run script.
2. Implement the handler and prove it with a recorded fixture.
3. Document the environment variables it needs (names only, never values).
4. Report how to deploy it and what to watch.`,
  },
  {
    id: 'tool',
    name: 'Tool',
    tagline: 'CLI or MCP server other builders can install',
    glyph: '⌗',
    machineSize: 'small',
    accent: 'var(--warn)',
    prompt: (idea, name) =>
      `${header(name, idea, 'A single-purpose tool with a clean CLI or an MCP server, plus a capy-addon.json manifest so it installs like any other add-on.')}

## First slice
1. Define the interface and the exact commands or tool calls.
2. Implement the happy path and fail loudly on bad input.
3. Write a real integration test that runs the tool.
4. Ship a capy-addon.json (name, version, kind, description, tags, files, install).`,
  },
  {
    id: 'game',
    name: 'Game',
    tagline: 'Playable loop with real feel, in the browser',
    glyph: '▲',
    machineSize: 'medium',
    accent: 'var(--bad)',
    prompt: (idea, name) =>
      `${header(name, idea, 'Canvas or WebGL with a fixed-timestep loop, input handling, and a playable build that loads in the browser.')}

## First slice
1. Build the loop with a placeholder rectangle that already feels good to control.
2. Add the core mechanic and one obstacle or target.
3. Tune juice: animation, sound hooks, screen feedback.
4. Give me a URL to play it.`,
  },
  {
    id: 'agent',
    name: 'Agent',
    tagline: 'Autonomous worker with tools, memory, and a schedule',
    glyph: '❋',
    machineSize: 'medium',
    accent: 'var(--good)',
    prompt: (idea, name) =>
      `${header(name, idea, 'An agent service with a tool registry, a durable task log, and a scheduler entry point.')}

## First slice
1. Define the tools the agent may call and their exact contracts.
2. Implement the run loop with retries and a hard cost ceiling.
3. Add a dry-run mode that proves the loop without spending.
4. Report the daily cost estimate and how to pause it.`,
  },
]
