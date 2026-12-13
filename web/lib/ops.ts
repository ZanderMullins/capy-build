import { OPERATIONS, type Operation, type OperationId, type OperationResponses } from './generated'
import { browserTransport, type JsonTransport } from './transport'

export type OpInput = Record<string, unknown>

type Call<Id extends OperationId> = (args?: OpInput) => Promise<OperationResponses[Id]>

export type OpsClient = {
  call: <Id extends OperationId>(id: Id, args?: OpInput) => Promise<OperationResponses[Id]>
  operations: readonly Operation[]
  byTag: Record<string, Operation[]>
} & {
  [group: string]: Call<OperationId> & Record<string, Call<OperationId>>
}

function fillPath(operation: Operation, args: OpInput): string {
  let path = operation.path
  for (const param of operation.pathParams) {
    const value = args[param] ?? (args.path as OpInput | undefined)?.[param]
    if (value === undefined || value === null) throw new Error(`${operation.id} needs a \`${param}\` argument`)
    path = path.replace(`{${param}}`, encodeURIComponent(String(value)))
  }
  return path
}

function buildQuery(operation: Operation, args: OpInput): string {
  const search = new URLSearchParams()
  const nested = (args.query as OpInput | undefined) ?? {}
  for (const key of operation.query) {
    const value = args[key] ?? nested[key]
    if (value === undefined || value === null || value === '') continue
    if (Array.isArray(value)) value.forEach((entry) => search.append(key, String(entry)))
    else search.set(key, String(value))
  }
  const qs = search.toString()
  return qs ? `?${qs}` : ''
}

function buildBody(operation: Operation, args: OpInput): unknown {
  if (args.body !== undefined) return args.body
  if (!operation.body) return undefined
  const meta = new Set([...operation.pathParams, ...operation.query, ...operation.header, 'path', 'query', 'header', 'body'])
  const rest = Object.fromEntries(Object.entries(args).filter(([key]) => !meta.has(key)))
  return Object.keys(rest).length || operation.bodyRequired ? rest : undefined
}

function buildHeaders(operation: Operation, args: OpInput): Record<string, string> {
  const headers: Record<string, string> = {}
  const nested = (args.header as OpInput | undefined) ?? {}
  for (const key of operation.header) {
    const value = args[key] ?? nested[key]
    if (value !== undefined && value !== null) headers[key] = String(value)
  }
  return headers
}

export function createOps(transport: JsonTransport = browserTransport): OpsClient {
  const call = (async (id: OperationId, args: OpInput = {}) => {
    const operation = OPERATIONS.find((entry) => entry.id === id)
    if (!operation) throw new Error(`Unknown operation ${id}`)
    return transport(`${fillPath(operation, args)}${buildQuery(operation, args)}`, {
      method: operation.method,
      body: buildBody(operation, args),
      headers: buildHeaders(operation, args),
      retry: operation.method === 'GET',
    })
  }) as OpsClient['call']

  const client: Record<string, unknown> = { call, operations: OPERATIONS }

  const byTag: Record<string, Operation[]> = {}
  for (const operation of OPERATIONS) {
    byTag[operation.tag] = byTag[operation.tag] ?? []
    byTag[operation.tag].push(operation)
  }
  client.byTag = byTag

  for (const operation of OPERATIONS) {
    const [group, ...rest] = operation.id.split('.')
    const name = rest.join('.') || group
    const bucket = (client[group] as Record<string, unknown>) ?? {}
    bucket[name] = (args: OpInput = {}) => call(operation.id, args)
    bucket.call = (args: OpInput = {}) => call(operation.id, args)
    client[group] = bucket
  }

  return client as OpsClient
}

/** The full platform surface, ready to call from the browser. */
export const ops = createOps()

export { OPERATIONS }
export type { OperationId, Operation }
