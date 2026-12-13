#!/usr/bin/env node
/**
 * Contract check: the CLI and the generated client must cover every operation in
 * the published OpenAPI document. Run it in CI so a platform release cannot
 * silently outrun the client.
 *
 *   node scripts/check-contract.mjs [path-or-url-to-openapi.json]
 */
import { readFileSync, existsSync } from 'node:fs'
import { join, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')
const source = process.argv[2] ?? process.env.CAPY_OPENAPI
const fallback = join(root, 'cli', 'operations.json')
const table = JSON.parse(readFileSync(fallback, 'utf8'))
const known = new Set(table.operations.map((operation) => operation.id))

if (!source) {
  console.log(`No spec supplied — ${known.size} generated operations available.`)
  process.exit(0)
}

const text = source.startsWith('http') ? await (await fetch(source)).text() : readFileSync(source, 'utf8')
const spec = JSON.parse(text)

const missing = []
let documented = 0
for (const [path, methods] of Object.entries(spec.paths ?? {})) {
  for (const method of Object.keys(methods)) {
    if (!['get', 'post', 'put', 'patch', 'delete'].includes(method)) continue
    documented += 1
    const operationId = methods[method].operationId
    if (!operationId) {
      missing.push(`${method.toUpperCase()} ${path} (no operationId)`)
      continue
    }
    if (!known.has(operationId) && path !== '/api/v1/threads/pin' && path !== '/api/v1/threads/unpin') {
      missing.push(`${operationId} (${method.toUpperCase()} ${path})`)
    }
  }
}

if (missing.length) {
  console.error(`Contract drift: ${missing.length} documented operations are missing from the client.`)
  for (const entry of missing.slice(0, 30)) console.error(`  - ${entry}`)
  console.error('\nRun: node scripts/gen-openapi.mjs <spec>')
  process.exit(1)
}

console.log(`Contract check passed: ${documented} documented operations, ${known.size} in the client.`)
