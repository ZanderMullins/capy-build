# Capy Build

A desktop-first builder client for the [Capy](https://capy.ai) agent platform. Capy Build wraps the
Capy API in a native app and gives builders a real workspace: start a build from a recipe, watch the
agent work over a live stream, install add-ons, and keep an eye on what it all costs.

> Capy Build is an open, community-built client. It is **not** an official Capy offering.

![The build view](docs/screenshot-build.png)

A glass workspace over an ambient aurora: pinned builds, status filters, a live trail of tool calls,
and a composer that can route a single message to a different model.

## What's in it

| Surface | What it does |
| --- | --- |
| **Builds** | Thread list with pinning and Working / Needs-you filters → detail with a live SSE transcript, status, model, per-thread spend, `interrupt` / `steer` / `queue` delivery, an optional per-message model, attachments, interrupt, stop, rename, and a thread menu for pin / regenerate title / mark unread / archive. |
| **Inspector** | A right-hand panel per thread: every subagent with its live status and cost, expandable read-only subagent transcripts, the thread's files with save-to-downloads, and thread metadata. |
| **New build** | Pick a recipe (web app, bot, tool, game, agent), name it, describe the idea, choose a project, model, and machine size — Capy Build opens a thread pre-seeded with a real build prompt. |
| **Projects** | Every project the key can see, its repositories, live builds and spend, with one-click "build here" that pre-fills the new-build flow. |
| **Automations** | Scheduled work as first-class citizens: list automations, create one from a template with a cron schedule in your own timezone. |
| **Add-ons** | Registry of tools, MCP servers, playbooks, automations, and UI add-ons. Every entry is a folder with a `capy-addon.json` manifest. Install, enable/disable, remove. |
| **Token armor** | Live credit balance with a budget ring, spend for the window, daily spend chart, model leaderboard, per-thread cost table, a cheap-model routing hint, a per-build cost alert, and CSV export of the daily series. |
| **Appearance** | Themes as data (four built in) with live self-previewing cards, six accent pairs, density, and a local UI add-on system for extra themes, command-palette entries, and declarative panels. |
| **Command palette** | <kbd>Ctrl/Cmd</kbd>+<kbd>K</kbd> for builds, recipes, themes, and add-on commands. <kbd>?</kbd> opens the shortcut sheet. |

## Two clients in one repo

- **`web/`** — the Next.js client (recommended): a full SPA served by Next, with the API key sealed in an
  encrypted httpOnly cookie and every Capy call proxied through the app's own routes. The browser never
  holds the key, and SSE is forwarded so live transcripts work without CORS or header tricks.
- **root** — the Electron desktop client, for offline work and OS-level notifications.

### Run the web client

```bash
cd web
npm install
npm run dev            # http://localhost:3000
```

Point it at a different API (a mock, a proxy, a self-hosted instance) with `CAPY_API_BASE`, and set
`CAPY_COOKIE_SECURE=true` when it is served over HTTPS.

```bash
CAPY_API_BASE=http://127.0.0.1:8787/api/v1 npm run start   # against the mock in ../scripts
```

## Live deployment

The web client runs at **https://build.failure.fail** (community instance).

It is a systemd service plus a dedicated Cloudflare tunnel on the failure.fail host:

```text
capy-build.service   npx next start -p 3010   (127.0.0.1 only)
capy-tunnel.service  cloudflared -> build.failure.fail -> 127.0.0.1:3010
```

Secrets live in `/opt/capy-build/capy-build.env` (mode 600): `CAPY_BUILD_SECRET` for cookie
encryption, `CAPY_API_BASE`, `CAPY_COOKIE_SECURE=true`. To ship a new revision:

```bash
bash /opt/capy-build/update.sh   # pull, build, restart
```

## Requirements

- Node.js 20 or newer
- A Capy API key (Capy app → **Settings → API**)

Cross-platform: Windows, macOS, and Linux.

## Run it

```bash
npm install
npm run dev          # Electron + Vite with hot reload
```

On first launch, paste your Capy API key. It is encrypted with your OS keychain where Electron's
`safeStorage` is available, kept in the app's own data directory, and only ever used as the
`Authorization: Bearer` header on requests to the API base URL you configure. It never reaches the
renderer process and is never sent anywhere else.

### Without a key

There is a mock of the Capy API in the repo, so you can drive the whole UI offline:

```bash
npm run mock         # http://127.0.0.1:8787/api/v1
npm run dev
```

Then set **Settings → API base URL** to `http://127.0.0.1:8787/api/v1` and sign in with any string.

## Build installers

```bash
npm run dist:linux   # AppImage + deb
npm run dist:mac     # dmg + zip
npm run dist:win     # NSIS + portable
```

Artifacts land in `release/`. Packaging is configured in `electron-builder.yml`; signing and
notarization are intentionally left to whoever ships a release.

![Token armor](docs/screenshot-armor.png)

![Subagent inspector](docs/screenshot-inspector.png)

## Beyond the transcript

- **Attachments both ways** — pick files into a message (uploaded through `POST /files` then a presigned
  `PUT`), or save anything the agent delivered straight to your Downloads folder.
- **Desktop notifications** — when a run finishes while the window is in the background, the OS tells you;
  clicking the notification opens that thread.
- **Real thread state** — pin, mark unread, regenerate the title, archive and unarchive all hit the API, not
  a local cache, so the web app and Capy Build agree.
- **Per-message routing** — send one message on a cheap model and the next on your best one, per the
  `SendMessageRequest` contract.

## Architecture

```text
electron/
  main.ts            window, menu, IPC surface, stream fan-out
  preload.ts         the only bridge into the renderer (contextBridge)
  store.ts           settings on disk + the API key via safeStorage
  addons.ts          registry reading, install/enable/remove
  capy/client.ts     typed client for the Capy REST API
  capy/stream.ts     SSE: frame parsing, resume with Last-Event-ID, backoff
shared/              types shared by both processes (API contract + manifests)
src/
  lib/store.ts       app state (zustand) and every action
  lib/feed.ts        pure reducer that merges stream frames into a transcript
  lib/bridge.ts      typed wrapper over window.capy
  views/             Builds, New build, Add-ons, Token armor, Appearance, Settings
  components/        transcript, composer, markdown, chart, palette, toasts
registry/            the bundled add-on registry
```

The renderer never talks to the network. Every Capy call happens in the main process, which keeps the
API key out of the web page and keeps the SSE stream alive across window reloads.

### The API contract

The client is built against <https://docs.capy.ai/api-reference/overview>:

- `GET /threads`, `GET /threads/{id}`, `POST /threads`, `PATCH /threads/{id}`
- `GET /threads/{id}/messages`, `POST /threads/{id}/message`, `POST /threads/{id}/interrupt`,
  `POST /threads/{id}/archive`
- `GET /threads/{id}/stream` — `status`, `transcript`, `run`, `turn`, `assistant`, `tool_call`,
  `heartbeat`, `done`, `error`
- `GET /models`, `GET /usage/balance`, `GET /usage`, `GET /usage/series`

Two streaming rules are implemented exactly as documented: `assistant` fragments accumulate under
their `callId` until a matching `transcript` entry replaces them, and unresolved live fragments are
dropped at the end of a run. Unknown event names are ignored.

## Add-on format

```json
{
  "name": "Playwright auditor",
  "version": "1.0.3",
  "kind": "mcp",
  "description": "Drive a real browser from the agent.",
  "tags": ["browser", "testing"],
  "files": ["mcp.json"],
  "install": {
    "steps": [{ "kind": "write", "from": "mcp.json", "to": ".capy/mcp/playwright.json" }],
    "env": ["OPTIONAL_VARIABLE_NAMES_ONLY"]
  }
}
```

`kind` is one of `tool`, `mcp`, `playbook`, `automation`, `ui`. A `ui` add-on may also carry `ui.theme`,
`ui.palettes`, and `ui.panels` — declarative only, so a skin can never execute code inside the client.

Add an add-on by dropping a directory with a manifest into `registry/`. See
[`registry/README.md`](registry/README.md) and the seven seeded examples:

| Add-on | Kind | What it gives you |
| --- | --- | --- |
| Ship it | playbook | The run → verify → PR → watch CI loop |
| Playwright auditor | mcp | Browser automation and screenshots |
| Sentry triage | mcp | Production errors as a starting point |
| Vercel ship | automation | Build, verify, deploy a preview |
| Contract guard | tool | OpenAPI linting in CI |
| Nightly standup | automation | A morning summary of every build |
| Midnight UI kit | ui | A skin, palette commands, and panels |

## Security notes

- The API key lives in the main process only; the renderer gets results, never credentials.
- The renderer runs with `contextIsolation`, no `nodeIntegration`, and a strict CSP.
- Every outbound link is handed to the OS browser; nothing navigates in-app.
- Add-on manifests may name environment variables but never carry their values.

## License

MIT — see [LICENSE](LICENSE).
