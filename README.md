# Capy Build

A client for the [Capy](https://api.capy.ai) agent platform: web, desktop and mobile,
one code path, plus a terminal client and an add-on runtime.

## What is in the box

| Surface | Where | What it does |
| --- | --- | --- |
| Web client | `web/` (Next.js) | The whole platform: builds, transcripts, issues, reviews, automations, projects, captains, usage, machines |
| Desktop app | `electron/`, `src/` | Same client as a native window, with a keychain, split streaming and **auto-updates** |
| Mobile app | `mobile/` (Capacitor) | Android/iOS shell around the deployed client, offline page, home-screen icon |
| CLI | `cli/capy-build.mjs` | Every documented operation from the terminal |
| Add-ons | `web/lib/addon-runtime.ts`, `web/lib/builtin-addons.ts` | Manifest-driven extensions with hooks, themes and palette actions |

## The platform surface is generated, not typed by hand

`scripts/gen-openapi.mjs` reads the published OpenAPI document and writes:

- `web/lib/generated/types.ts` — 230 schema types
- `web/lib/generated/ops.ts` — 122 operations as data
- `cli/operations.json` — the same table for the CLI

`web/lib/ops.ts` turns that table into a typed client, so a new endpoint appears in the
app's client, the CLI and the contract test at the same time:

```ts
import { ops } from './lib/ops'

await ops.threads.list({ limit: 20 })
await ops.messages.send({ threadId, body: { text, delivery: 'queue', clientKey } })
await ops.automations.trigger({ automationId })
```

Regenerate after a platform change, and CI fails if the checked-in copy drifts:

```bash
node scripts/gen-openapi.mjs              # fetch and regenerate
node scripts/check-contract.mjs <spec>    # verify nothing documented is missing
```

## Reliability in the client core

- `web/lib/transport.ts` — retries with exponential backoff for idempotent calls and
  429/5xx, `Retry-After` support, abort signals, JSON encoding, error normalisation.
- `web/lib/queue.ts` — a durable outbox: anything sent while offline is stored and
  replayed in order with the platform's `clientKey` de-duplication.
- `web/lib/local.ts` — a full local mode: seeded data, canned agent replies, no network.
- `web/lib/errors.ts` — one error type carrying status, platform tag and retryability.

## Desktop

```bash
npm install
npm run dev            # electron + vite
npm run dist:linux     # AppImage + deb in ./release
```

Auto-update: `electron/updater.ts` follows the GitHub release feed declared in
`electron-builder.yml`. It checks on launch and every six hours, downloads in the
background, and the window shows a banner with *Restart & install* when the update is
ready. `Help ▸ Check for Updates…` runs it on demand. Tagging `v0.2.x` and letting
`.github/workflows/release.yml` run publishes installers plus the `latest*.yml`
metadata the updater reads.

## Mobile

See [mobile/README.md](mobile/README.md). The shell loads the deployed client, so a
web deploy reaches phones immediately; the native side supplies icon, splash, back
gesture and an offline retry page. `npm run resources` in `mobile/` regenerates icons
from `web/public/brand`, and CI produces a debug APK on every change.

## Add-ons

An add-on is a manifest (`AddonManifest`) with install steps, declared permissions,
hooks and optional UI contributions. `AddonRegistry` installs, enables, disables and
configures them; `dispatchHook` fans application events out to whoever subscribed.

Six ship built in — `pr-babysitter`, `nightly-triage`, `spend-guard`, `mcp-bridge`,
`issue-sync`, `sunset-theme` — and any manifest that passes `validateManifest` can be
installed at runtime:

```ts
import { AddonRegistry, validateManifest } from './lib/addon-runtime'
import { BUILTIN_ADDONS } from './lib/builtin-addons'

const registry = new AddonRegistry(BUILTIN_ADDONS)
const checked = validateManifest(myManifest)
if (checked.ok) registry.install(checked.manifest)
```

## CLI

```bash
export CAPY_API_KEY=...
node cli/capy-build.mjs threads list --limit 5
node cli/capy-build.mjs threads new "fix the failing test and open a PR"
node cli/capy-build.mjs say <threadId> "now add a regression test"
node cli/capy-build.mjs watch <threadId>
node cli/capy-build.mjs call automations.trigger --automationId <id>
node cli/capy-build.mjs ops --tag reviews
```

Anything without a shorthand is reachable through `call <operationId>`.

## Tests

```bash
cd web && npm test        # 19 tests: op table, URL building, retries, add-ons, outbox
```

## Deployment

The web client runs as `capy-build.service` on the host, served through a Cloudflare
tunnel at <https://build.failure.fail>. `/opt/capy-build/update.sh` pulls `main`,
rebuilds and restarts.

## Licence

MIT. The mascot art in `web/public/brand` belongs to Capy; this is a community client.
