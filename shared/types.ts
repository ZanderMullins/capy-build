// Types that mirror the Capy API contract (https://docs.capy.ai/api-reference/overview).

export type ThreadStatus = 'working' | 'waiting' | 'idle' | 'failed' | 'archived'

export type MachineSize = 'small' | 'medium' | 'large' | 'ultra' | 'hyper'

export interface UsageTotals {
  llmCredits: number
  imageCredits: number
  vmCredits: number
  totalCredits: number
}

export interface Thread {
  id: string
  projectId: string | null
  title: string | null
  status: ThreadStatus
  archived: boolean
  lastModelId: string | null
  usage: UsageTotals
  createdAt: string
  updatedAt: string
  lastActivityAt: string | null
  hasUnreads: boolean
  needsYou?: boolean
  visibility?: 'org' | 'private'
  crewCount?: number
}

export interface ThreadPage {
  items: Thread[]
  cursor: string | null
}

export type MessageSource = 'user' | 'assistant' | 'tool'

export interface Message {
  id: string
  source: MessageSource
  tool?: string
  text: string
  authorName?: string
  model?: string
  callId?: string
  createdAt?: string
}

export interface TranscriptPage {
  items: Message[]
  cursor: string | null
  beforeCursor: string | null
}

export interface Model {
  id: string
  name: string
  billing: string
  /** 'capy' for Capy credits, 'org_credential', 'member_credential', 'member_seat'. */
  route: string | { unsupported: string } | unknown
  reasoningModes: string[]
  fast: boolean
  pro: boolean
  ultrafast: boolean
}

export interface ModelList {
  items: Model[]
  default: { modelId: string; source: string; skips?: Array<{ modelId: string; reason: string }> } | null
}

export interface UsageBalance {
  currency: string
  remainingDollars: number | null
  unlimited: boolean
  periodStart: string | null
  periodEnd: string | null
}

export interface UsageDollars {
  llmDollars: number
  imageDollars: number
  vmDollars: number
  totalDollars: number
  standaloneTokenFeeDollars: number
  billedDollars: number
}

export interface UsageReport {
  from: string
  to: string
  totals: UsageDollars
  tokens: {
    inputTokens: number
    outputTokens: number
    cacheReadTokens: number
    cacheWriteTokens: number
  }
  models: Array<{
    model: string
    label: string
    dollars: number
    unbilled: boolean
    tokens: UsageReport['tokens']
  }>
  members: Array<Record<string, unknown>>
  images: Array<Record<string, unknown>>
}

export interface UsageSeriesItem {
  start: string
  end: string
  dimensions: {
    userId?: string | null
    threadId?: string | null
    itemType?: string | null
    itemId?: string | null
    model?: string | null
    label?: string | null
  }
  llmDollars: number
  imageDollars: number
  vmDollars: number
  standaloneTokenFeeDollars: number
  billedDollars: number
  tokens: {
    inputTokens: number
    outputTokens: number
    cacheReadTokens: number
    cacheWriteTokens: number
  }
}

export interface UsageSeries {
  currency: string
  from: string
  to: string
  granularity: 'day' | 'hour'
  groupBy: string[]
  items: UsageSeriesItem[]
  cursor: string | null
}

/** One frame from /threads/{id}/stream, already normalised by the main process. */
export type StreamEvent =
  | { type: 'connection'; state: 'connecting' | 'open' | 'retrying' | 'closed'; detail?: string }
  | { type: 'status'; threadId: string; status: ThreadStatus }
  | { type: 'transcript'; message: Message }
  | { type: 'run'; phase: 'start' | 'end' }
  | { type: 'turn'; phase: 'start' } | { type: 'turn'; phase: 'end'; outcome: 'settled' | 'aborted' | 'dropped' }
  | { type: 'assistant'; callId: string; text: string }
  | { type: 'tool_call'; callId: string; name: string; text: string }
  | { type: 'heartbeat' }
  | { type: 'done' }
  | { type: 'error'; code: string; message: string }

export interface Settings {
  apiBaseUrl: string
  defaultModelId: string | null
  /** Cheap model the client suggests for mechanical subtasks. */
  mechanicalModelId: string | null
  defaultMachineSize: MachineSize
  /** Alert when a single thread's running cost passes this many dollars. */
  costAlertThreshold: number
  themeId: string
  /** Accent pair applied on top of the theme. */
  accentId: string
  density: 'comfortable' | 'compact'
  showHeartbeats: boolean
  pinnedThreadIds: string[]
  sidebarFilter: 'all' | 'working' | 'needs-you'
}

export const DEFAULT_SETTINGS: Settings = {
  apiBaseUrl: 'https://api.capy.ai/api/v1',
  defaultModelId: null,
  mechanicalModelId: null,
  defaultMachineSize: 'medium',
  costAlertThreshold: 5,
  themeId: 'midnight',
  accentId: 'aurora',
  density: 'comfortable',
  showHeartbeats: false,
  pinnedThreadIds: [],
  sidebarFilter: 'all',
}

export interface AuthState {
  authenticated: boolean
  encrypted: boolean
  /** Last four characters of the key, so people can tell which one is stored. */
  hint: string | null
}

export interface CreateThreadInput {
  message: string
  title?: string
  modelId?: string | null
  machineSize?: MachineSize
  projectId?: string | null
}

export type Delivery = 'interrupt' | 'steer' | 'queue'

export interface KeyValue {
  key: string
  value: string
}

export type SubagentStatus = 'working' | 'waiting' | 'idle' | 'done' | 'failed'

export interface Subagent {
  id: string
  threadId: string
  parentId: string
  subagentPath: string
  taskPath: string
  title: string | null
  status: SubagentStatus
  archived: boolean
  usage: UsageTotals
  createdAt: string
  updatedAt: string
  lastActivityAt: string | null
}

export interface SubagentPage {
  items: Subagent[]
  cursor: string | null
}

export interface ThreadAttachment {
  id: string
  name: string
  mediaType: string
  sizeBytes: number
  title?: string
  messageId: string
  source: 'user' | 'assistant'
  createdAt: string
}

export interface AttachmentPage {
  items: ThreadAttachment[]
  cursor: string | null
  beforeCursor: string | null
}

export interface ProjectRepo {
  name?: string
  fullName?: string
  url?: string
  defaultBranch?: string
  [key: string]: unknown
}

export interface Project {
  id: string
  name: string
  description: string | null
  code: string
  visibility: 'org' | 'private'
  repos: ProjectRepo[]
  createdAt: string
  updatedAt: string
}

export type AutomationTrigger =
  | { type: 'schedule'; cron: string; timezone: string }
  | { type: 'github'; event: string; conditions?: Record<string, unknown> }
  | { type: 'incoming_webhook' }

export interface Automation {
  id: string
  projectId: string
  name: string
  description: string | null
  prompt: string
  triggers: AutomationTrigger[]
}

export interface AutomationInput {
  projectId: string
  name: string
  description?: string
  prompt: string
  triggers: AutomationTrigger[]
}

export interface UploadedFile {
  fileId: string
  name: string
}
