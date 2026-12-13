#!/usr/bin/env node
/**
 * Turns the Capy OpenAPI document into typed modules:
 *   web/lib/generated/types.ts  — every schema as a TypeScript type
 *   web/lib/generated/ops.ts    — every operation as data (method, path, params, body, response)
 *   web/lib/generated/index.ts  — the two above, plus a union of operation ids
 *
 * Usage: node scripts/gen-openapi.mjs [path-to-openapi.json]
 * Without an argument it fetches $CAPY_API_BASE/openapi.json, then falls back to
 * ~/.capy/work/capybuild/openapi.json.
 */
import { readFileSync, writeFileSync, mkdirSync, existsSync } from 'node:fs'
import { homedir } from 'node:os'
import { join, dirname } from 'node:path'

const OUT = join(process.cwd(), 'web', 'lib', 'generated')

const source = process.argv[2] ?? process.env.CAPY_OPENAPI
let spec
if (source) {
  spec = JSON.parse(readFileSync(source, 'utf8'))
} else {
  const base = process.env.CAPY_API_BASE?.replace(/\/$/, '')
  const fallback = join(homedir(), '.capy', 'work', 'capybuild', 'openapi.json')
  const paths = [base ? `${base}/openapi.json` : null, fallback].filter(Boolean)
  for (const candidate of paths) {
    if (!candidate.startsWith('http') && !existsSync(candidate)) continue
    const body = candidate.startsWith('http') ? await (await fetch(candidate)).text() : readFileSync(candidate, 'utf8')
    if (body.trim().startsWith('{')) {
      spec = JSON.parse(body)
      break
    }
  }
}
if (!spec) {
  console.error('No OpenAPI document found. Pass a path or set CAPY_API_BASE.')
  process.exit(1)
}

const schemas = spec.components?.schemas ?? {}

const pascal = (name) => name.replace(/[^A-Za-z0-9_$]+/g, '_')
const tsName = (name) => {
  const clean = pascal(name)
  return /^[A-Za-z_$]/.test(clean) ? clean : `T${clean}`
}
const refName = (ref) => tsName(ref.split('/').pop())
const propKey = (key) => (/^[A-Za-z_$][\w$]*$/.test(key) ? key : JSON.stringify(key))

function literalUnion(values) {
  return values
    .map((value) => (typeof value === 'string' ? JSON.stringify(value) : String(value)))
    .join(' | ')
}

function typeOf(schema, depth = 0) {
  if (!schema || typeof schema !== 'object') return 'unknown'
  if (schema.$ref) return refName(schema.$ref)
  if (schema.const !== undefined) return literalUnion([schema.const])
  if (schema.enum) {
    const base = literalUnion(schema.enum)
    return schema.type === 'null' || !schema.enum.length ? 'null' : base
  }
  if (schema.anyOf || schema.oneOf) {
    const branches = (schema.anyOf ?? schema.oneOf).map((part) => typeOf(part, depth + 1))
    return [...new Set(branches)].join(' | ')
  }
  if (schema.allOf) {
    return schema.allOf.map((part) => typeOf(part, depth + 1)).join(' & ')
  }
  switch (schema.type) {
    case 'string':
      return 'string'
    case 'integer':
    case 'number':
      return 'number'
    case 'boolean':
      return 'boolean'
    case 'null':
      return 'null'
    case 'array': {
      const item = typeOf(schema.items, depth + 1)
      return item.includes(' ') ? `Array<${item}>` : `${item}[]`
    }
    case 'object': {
      if (!schema.properties && schema.additionalProperties) {
        const value = schema.additionalProperties === true ? 'unknown' : typeOf(schema.additionalProperties, depth + 1)
        return `Record<string, ${value}>`
      }
      if (!schema.properties) return 'Record<string, unknown>'
      const required = new Set(schema.required ?? [])
      const lines = Object.entries(schema.properties).map(([key, value]) => {
        const optional = required.has(key) ? '' : '?'
        return `  ${propKey(key)}${optional}: ${typeOf(value, depth + 1)}`
      })
      if (schema.additionalProperties && schema.additionalProperties !== false) {
        const value = schema.additionalProperties === true ? 'unknown' : typeOf(schema.additionalProperties, depth + 1)
        lines.push(`  [key: string]: ${value === 'unknown' ? 'unknown' : `${value} | undefined`}`)
      }
      return `{\n${lines.join('\n')}\n}`
    }
    default:
      return 'unknown'
  }
}

const typeLines = []
for (const [name, schema] of Object.entries(schemas)) {
  const identifier = tsName(name)
  const body = typeOf(schema, 0)
  const plainObject = schema.type === 'object' && !schema.anyOf && !schema.oneOf && !schema.allOf && !schema.$ref
  if (plainObject && body.startsWith('{')) typeLines.push(`export interface ${identifier} ${body}`)
  else typeLines.push(`export type ${identifier} = ${body}`)
}

writeFileSync(
  join(OUT, 'types.ts'),
  `/* Generated from ${spec.info?.title ?? 'the Capy API'} ${spec.info?.version ?? ''} by scripts/gen-openapi.mjs. Do not edit. */\n\n${typeLines.join('\n\n')}\n`,
)

const knownTypes = new Set(Object.keys(schemas).map(tsName))
const qualify = (type) =>
  type.replace(/\b[A-Za-z_$][\w$]*\b/g, (word) => (knownTypes.has(word) ? `Types.${word}` : word))

/* A handful of routes share an operationId upstream; name them ourselves. */
const ID_OVERRIDES = {
  'POST /api/v1/threads/pin': 'threads.pin',
  'POST /api/v1/threads/unpin': 'threads.unpin',
}

const operations = []
const seenIds = new Set()
for (const [path, methods] of Object.entries(spec.paths ?? {})) {
  for (const [method, op] of Object.entries(methods)) {
    if (!['get', 'post', 'put', 'patch', 'delete'].includes(method)) continue
    const params = op.parameters ?? []
    const query = params.filter((p) => p.in === 'query').map((p) => p.name)
    const pathParams = params.filter((p) => p.in === 'path').map((p) => p.name)
    const header = params.filter((p) => p.in === 'header').map((p) => p.name)
    const bodyRef = op.requestBody?.content?.['application/json']?.schema
    const ok =
      op.responses?.['200'] ?? op.responses?.['201'] ?? op.responses?.['202'] ?? op.responses?.['204'] ?? null
    const responseRef = ok?.content?.['application/json']?.schema
    const override = ID_OVERRIDES[`${method.toUpperCase()} ${path}`]
    let id = override ?? op.operationId ?? `${method}.${path}`
    if (seenIds.has(id)) id = `${op.tags?.[0] ?? 'misc'}.${method}${path.replace(/[^a-zA-Z0-9]+/g, ' ').trim().split(' ').map((part, index) => (index === 0 ? part : part[0].toUpperCase() + part.slice(1))).join('')}`
    seenIds.add(id)
    operations.push({
      id,
      method: method.toUpperCase(),
      path: path.replace('/api/v1', ''),
      tag: (op.tags ?? ['misc'])[0],
      summary: op.summary ?? '',
      pathParams,
      query,
      header,
      body: bodyRef ? qualify(typeOf(bodyRef)) : null,
      bodyRequired: Boolean(op.requestBody?.required),
      response: responseRef ? qualify(typeOf(responseRef)) : 'unknown',
      deprecated: Boolean(op.deprecated),
    })
  }
}
operations.sort((a, b) => a.id.localeCompare(b.id))

const opsTs = `/* Generated by scripts/gen-openapi.mjs. Do not edit. */
import type * as Types from './types'

export type OperationId =
${operations.map((op) => `  | ${JSON.stringify(op.id)}`).join('\n')}

export interface Operation {
  id: OperationId
  method: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE'
  path: string
  tag: string
  summary: string
  pathParams: string[]
  query: string[]
  header: string[]
  body: string | null
  bodyRequired: boolean
  response: string
  deprecated: boolean
}

export const OPERATIONS = [
${operations
  .map(
    (op) =>
      `  { id: ${JSON.stringify(op.id)}, method: ${JSON.stringify(op.method)}, path: ${JSON.stringify(op.path)}, tag: ${JSON.stringify(op.tag)}, summary: ${JSON.stringify(op.summary)}, pathParams: ${JSON.stringify(op.pathParams)}, query: ${JSON.stringify(op.query)}, header: ${JSON.stringify(op.header)}, body: ${JSON.stringify(op.body)}, bodyRequired: ${op.bodyRequired}, response: ${JSON.stringify(op.response)}, deprecated: ${op.deprecated} } as const,`,
  )
  .join('\n')}
] as const satisfies readonly Operation[]

export const OPERATION_INDEX: Record<string, Operation> = Object.fromEntries(
  OPERATIONS.map((op) => [op.id, op as Operation]),
)

export type OperationResponses = {
${operations.map((op) => `  ${JSON.stringify(op.id)}: ${op.response}`).join('\n')}
}
`

writeFileSync(join(OUT, 'ops.ts'), opsTs)
writeFileSync(
  join(OUT, 'index.ts'),
  `export * from './types'\nexport * from './ops'\n`,
)

writeFileSync(
  join(process.cwd(), 'cli', 'operations.json'),
  JSON.stringify(
    {
      title: spec.info?.title ?? 'Capy API',
      version: spec.info?.version ?? '',
      generatedAt: new Date().toISOString(),
      operations,
    },
    null,
    1,
  ),
)

mkdirSync(OUT, { recursive: true })
console.log(`generated ${Object.keys(schemas).length} types and ${operations.length} operations into ${OUT}`)
