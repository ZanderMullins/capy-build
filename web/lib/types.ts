export type ThreadStatus = 'working' | 'waiting' | 'idle' | 'failed' | 'archived'
export type MachineSize = 'small' | 'medium' | 'large' | 'ultra' | 'hyper'
export type Delivery = 'interrupt' | 'steer' | 'queue'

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
  crewCount?: number
}

export interface ThreadPage {
  items: Thread[]
  cursor: string | null
}

export interface Message {
  id: string
  source: 'user' | 'assistant' | 'tool'
  tool?: string
  text: string
  authorName?: string
  model?: string
  callId?: string
  createdAt?: string
  pending?: boolean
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
  route: string | unknown
  reasoningModes: string[]
  fast: boolean
  pro: boolean
  ultrafast: boolean
}

export interface ModelList {
  items: Model[]
  default: { modelId: string; source: string } | null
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

export interface UsageTokens {
  inputTokens: number
  outputTokens: number
  cacheReadTokens: number
  cacheWriteTokens: number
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
  tokens: UsageTokens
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

export interface UsageReport {
  from: string
  to: string
  totals: UsageDollars
  tokens: UsageTokens
  models: Array<{ model: string; label: string; dollars: number; unbilled: boolean; tokens: UsageTokens }>
}

export interface Subagent {
  id: string
  threadId: string
  parentId: string
  subagentPath: string
  taskPath: string
  title: string | null
  status: 'working' | 'waiting' | 'idle' | 'done' | 'failed'
  archived: boolean
  usage: UsageTotals
  createdAt: string
  updatedAt: string
  lastActivityAt: string | null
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

export interface ProjectRepo {
  name?: string
  fullName?: string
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

export interface Folder {
  id: string
  name: string | null
  kind: 'pinned' | 'custom'
  visibility: 'private' | 'shared'
  section: 'threads' | 'captains'
  createdAt: string
  updatedAt: string
}

export interface IssueStateRef {
  id?: string
  name?: string
  type?: 'open' | 'closed'
  color?: string
  icon?: string
}

export interface Issue {
  id: string
  code: string
  number: number
  projectId: string
  title: string
  state: IssueStateRef
  priority: string | null
  dueAt: string | null
  createdAt?: string
  updatedAt?: string
  labels?: Array<{ id?: string; name?: string; color?: string }>
  assignees?: Array<{ id?: string; name?: string }>
}

export interface IssueState {
  id: string
  name: string
  type: 'open' | 'closed'
  color?: string
  icon?: string
}

export interface EnvVar {
  name: string
  description: string | null
  updatedAt: string
}

export type StreamEvent =
  | { type: 'connection'; state: 'connecting' | 'open' | 'retrying' | 'closed' }
  | { type: 'status'; threadId: string; status: ThreadStatus }
  | { type: 'transcript'; message: Message }
  | { type: 'run'; phase: 'start' | 'end' }
  | { type: 'turn'; phase: 'start' }
  | { type: 'turn'; phase: 'end'; outcome: 'settled' | 'aborted' | 'dropped' }
  | { type: 'assistant'; callId: string; text: string }
  | { type: 'tool_call'; callId: string; name: string; text: string }
  | { type: 'heartbeat' }
  | { type: 'done' }
  | { type: 'error'; code: string; message: string }

export interface Settings {
  defaultModelId: string | null
  mechanicalModelId: string | null
  defaultMachineSize: MachineSize
  costAlertThreshold: number
  themeId: string
  accentId: string
  density: 'comfortable' | 'compact'
  pinnedThreadIds: string[]
  sidebarFilter: 'all' | 'working' | 'needs-you'
}

export const DEFAULT_SETTINGS: Settings = {
  defaultModelId: null,
  mechanicalModelId: null,
  defaultMachineSize: 'medium',
  costAlertThreshold: 5,
  themeId: 'graphite',
  accentId: 'default',
  density: 'comfortable',
  pinnedThreadIds: [],
  sidebarFilter: 'all',
}

/** Capy credits are billed at $1 per 1,000. */
export const CREDITS_PER_DOLLAR = 1000
export const creditsToDollars = (credits: number): number => credits / CREDITS_PER_DOLLAR
