/* Generated from Capy API 1.0.0 by scripts/gen-openapi.mjs. Do not edit. */

export interface capy_RateLimitedEncoded {
  _tag: "capy/RateLimited"
  retryAfterSeconds: number
}

export interface capy_ForbiddenEncoded {
  _tag: "capy/Forbidden"
  mfaRequiredOrgId?: string
  ssoRequired?: boolean
  passkeyRequired?: boolean
}

export interface capy_UnauthorizedEncoded {
  _tag: "capy/Unauthorized"
}

export interface ModelListEncoded {
  items: ModelEncoded[]
  default: DefaultedModel_1
}

export interface DefaultedModel_1 {
  modelId: string
  source: "personal" | "service_user" | "slack" | "linear" | "org" | "platform"
  skipped: ModelDefaultSkip[]
}

export interface ModelDefaultSkip {
  modelId: string
  source: "personal" | "service_user" | "slack" | "linear" | "org" | "platform"
  reason: string
}

export interface ModelEncoded {
  id: string
  name: string
  billing: string
  route: "member_seat" | "member_credential" | "org_credential" | "capy" | UnsupportedMember_13
  reasoningModes: Array<"none" | "instant" | "minimal" | "low" | "medium" | "high" | "xhigh" | "max" | "persistent">
  fast: boolean
  pro: boolean
  ultrafast: boolean
}

export type UnsupportedMember_13 = string

export interface UserListEncoded {
  items: UserEncoded[]
}

export interface UserEncoded {
  id: string
  email: string | null
  firstName: string | null
  lastName: string | null
}

export interface capy_BillingAuthorityUnavailableEncoded {
  _tag: "capy/BillingAuthorityUnavailable"
}

export interface UsageBalanceEncoded {
  currency: "USD"
  remainingDollars: number | "Infinity" | "-Infinity" | "NaN" | null
  unlimited: boolean
  periodStart: string | null
  periodEnd: string | null
}

export interface capy_UsageUnavailableEncoded {
  _tag: "capy/UsageUnavailable"
}

export interface capy_InvalidRequestEncoded {
  _tag: "capy/InvalidRequest"
  message: string
}

export interface UsageSeriesPageEncoded {
  currency: "USD"
  from: string
  to: string
  granularity: "day" | "hour"
  groupBy: Array<"user" | "thread" | "item">
  items: UsageSeriesItemEncoded[]
  cursor: string | null
}

export interface UsageSeriesItemEncoded {
  start: string
  end: string
  dimensions: UsageDimensionsEncoded
  llmDollars: number | "Infinity" | "-Infinity" | "NaN"
  imageDollars: number | "Infinity" | "-Infinity" | "NaN"
  vmDollars: number | "Infinity" | "-Infinity" | "NaN"
  standaloneTokenFeeDollars: number | "Infinity" | "-Infinity" | "NaN"
  billedDollars: number | "Infinity" | "-Infinity" | "NaN"
  referenceDollars: UsageReferenceDollarsEncoded
  tokens: UsageTokenTotalsEncoded
}

export interface UsageTokenTotalsEncoded {
  inputTokens: number | "Infinity" | "-Infinity" | "NaN"
  outputTokens: number | "Infinity" | "-Infinity" | "NaN"
  cacheReadTokens: number | "Infinity" | "-Infinity" | "NaN"
  cacheWriteTokens: number | "Infinity" | "-Infinity" | "NaN"
}

export interface UsageReferenceDollarsEncoded {
  connectedSubscription: number | "Infinity" | "-Infinity" | "NaN"
  byok: number | "Infinity" | "-Infinity" | "NaN"
}

export interface UsageDimensionsEncoded {
  userId?: string
  threadId?: string
  itemType?: "llm" | "review" | "machine" | "image"
  itemId?: string
  model?: string
  label?: string
}

export interface UsageReportEncoded {
  from: string
  to: string
  totals: UsageDollarsEncoded
  tokens: UsageTokenTotalsEncoded
  members: UsageMemberDollarsEncoded[]
  models: UsageModelDollarsEncoded[]
  images: UsageImageDollarsEncoded[]
}

export interface UsageImageDollarsEncoded {
  endpoint: string
  label: string
  dollars: number | "Infinity" | "-Infinity" | "NaN"
}

export interface UsageModelDollarsEncoded {
  model: string
  label: string
  dollars: number | "Infinity" | "-Infinity" | "NaN"
  unbilled: boolean
  tokens: UsageTokenTotalsEncoded
}

export interface UsageMemberDollarsEncoded {
  principalUserId: string | null
  llmDollars: number | "Infinity" | "-Infinity" | "NaN"
  imageDollars: number | "Infinity" | "-Infinity" | "NaN"
  vmDollars: number | "Infinity" | "-Infinity" | "NaN"
  totalDollars: number | "Infinity" | "-Infinity" | "NaN"
  standaloneTokenFeeDollars: number | "Infinity" | "-Infinity" | "NaN"
  billedDollars: number | "Infinity" | "-Infinity" | "NaN"
}

export interface UsageDollarsEncoded {
  llmDollars: number | "Infinity" | "-Infinity" | "NaN"
  imageDollars: number | "Infinity" | "-Infinity" | "NaN"
  vmDollars: number | "Infinity" | "-Infinity" | "NaN"
  totalDollars: number | "Infinity" | "-Infinity" | "NaN"
  standaloneTokenFeeDollars: number | "Infinity" | "-Infinity" | "NaN"
  billedDollars: number | "Infinity" | "-Infinity" | "NaN"
}

export interface ReviewFilterDeletedEncoded {
  id: string
  deleted: boolean
}

export interface ReviewIgnorePathsEncoded {
  id: string
  repo: string | null
  githubRepoId: number | "Infinity" | "-Infinity" | "NaN" | null
  patterns: string[]
  skipped: boolean
  source: "hand" | "greptile"
  createdByUserId: string | null
  createdByName: string | null
  createdAt: string
  updatedAt: string
}

export interface UpdateReviewIgnorePathsRequest {
  repo: string | null
  patterns: string[]
}

export interface CreateReviewIgnorePathsRequest {
  repo: string | null
  patterns: string[]
}

export interface ReviewIgnorePathsListEncoded {
  ignorePaths: ReviewIgnorePathsEncoded[]
}

export interface ReviewFilterRuleEncoded {
  id: string
  repo: string | null
  githubRepoId: number | "Infinity" | "-Infinity" | "NaN" | null
  conditions: ReviewFilterCondition[]
  repositoryCondition?: ReviewFilterRepositoryCondition
  skipped: boolean
  source: "hand" | "greptile"
  createdByUserId: string | null
  createdByName: string | null
  createdAt: string
  updatedAt: string
}

export interface ReviewFilterRepositoryCondition {
  not: boolean
  repoIds: Array<number | "Infinity" | "-Infinity" | "NaN">
}

export interface ReviewFilterCondition {
  field: "label" | "base_branch" | "title_or_body" | "author"
  not: boolean
  values: string[]
}

export interface UpdateReviewFilterRuleRequest {
  repo: string | null
  conditions: ReviewFilterCondition[]
  repositoryCondition?: ReviewFilterRepositoryCondition
}

export interface CreateReviewFilterRuleRequest {
  repo: string | null
  conditions: ReviewFilterCondition[]
  repositoryCondition?: ReviewFilterRepositoryCondition
}

export interface ReviewFilterRuleListEncoded {
  rules: ReviewFilterRuleEncoded[]
  repositories?: Array<{
  githubRepoId: number | "Infinity" | "-Infinity" | "NaN"
  repo: string
}>
  repositoryConditionsEnabled?: boolean
}

export interface ReviewRuleUpdatedEncoded {
  id: string
  rule: ReviewRuleEncoded | null
  deleted: boolean
}

export interface ReviewRuleEncoded {
  id: string
  body: string
  scopes: Array<{
  repo: string | null
  paths: string[]
  githubRepoId: number | "Infinity" | "-Infinity" | "NaN" | null
  covered: boolean
  heldByCaller: boolean
}>
  file: {
  repo: string
  path: string
  githubRepoId: number | "Infinity" | "-Infinity" | "NaN"
  covered: boolean
} | null
  status: "active" | "inactive"
  source: "app" | "api" | "tool" | "comment"
  sourceRef: string | null
  createdByUserId: string | null
  createdByName: string | null
  firedCount: number | "Infinity" | "-Infinity" | "NaN"
  lastFired: {
  repo: string
  prNumber: number
  at: string
} | null
  createdAt: string
  updatedAt: string
}

export interface UpdateReviewRuleRequest {
  body?: string
  scopes?: Array<{
  repo: string | null
  paths: string[]
}>
  file?: ReviewRuleFileSelection
  status?: "active" | "inactive"
}

export type ReviewRuleFileSelection = {
  repo: string
  path: string
} | null

export interface ReviewRuleCreatedEncoded {
  rule: ReviewRuleEncoded
}

export interface CreateReviewRuleRequest {
  body: string
  scopes?: Array<{
  repo: string | null
  paths: string[]
}>
  file?: ReviewRuleFileSelection
  status?: "active" | "inactive"
}

export interface ReviewRuleListEncoded {
  rules: ReviewRuleEncoded[]
  nextCursor: string | null
}

export interface ReviewRuleReadEncoded {
  rule: ReviewRuleEncoded | null
}

export interface capy_ReviewRefusedEncoded {
  _tag: "capy/ReviewRefused"
  reason: string
}

export interface PullReviewStateEncoded {
  threadId: string
  reviewedHeadSha: string | null
  currentRequestId: string | null
  rounds: PullReviewRoundEncoded[]
  findings: PullFindingEncoded[]
}

export interface PullFindingEncoded {
  id: string
  ruleId: string | null
  memory: PullFindingMemoryEncoded | null
  telemetry: {
  window: string | null
  note?: string
} | null
  requestId: string
  observingHeadSha: string
  githubAnchor: {
  headSha: string
  file: string
  line: number | null
  startLine: number | null
  side: "LEFT" | "RIGHT"
  outdated: boolean
} | null
  kind: "issue" | "note"
  severity: "low" | "medium" | "high" | null
  confidence: "confirmed" | "investigate" | null
  category: "bug" | "risk" | "maintainability" | "refactor" | null
  summary: string
  detail: string | null
  suggestion: string | null
  file: string | null
  line: number | null
  startLine: number | null
  files: string[] | null
  status: "open" | "resolved" | "irrelevant"
  statusSource: "review" | "jam" | "user" | null
  statusReason: string | null
  githubCommentId: number | "Infinity" | "-Infinity" | "NaN" | null
  githubCommentUrl?: string
  humanResolvedAt: string | null
  githubDeliveryExpired: boolean
  humanResolvedBy: string | null
  humanResolvedHeadSha: string | null
  createdAt: string
  updatedAt: string
}

export interface PullFindingMemoryEncoded {
  volumeId: string
  versionId: string
  path: string
  title: string
}

export interface PullReviewRoundEncoded {
  approval?: {
  status: "approved" | "withdrawal_pending" | "withdrawn"
  reason: string | null
}
  requestId: string
  skipped: boolean
  skipReason: "unchanged_patch_rebase" | "unchanged_patch_push" | null
  tier: "low" | "medium" | "high" | null
  baselineSha: string | null
  status: "pending" | "running" | "completed" | "failed" | "stale"
  trigger: "automatic" | "manual" | "force_refresh"
  githubReviewId: number | "Infinity" | "-Infinity" | "NaN" | null
  title: string | null
  headSha: string
  failureReason: string | null
  failureMessage: string | null
  memory: PullReviewRoundMemoryEncoded | null
  memoryReason: "no_project" | "several_projects" | "memory_off" | "empty" | "fork" | null
  memorySelection: "index" | "paths" | "select"
  createdAt: string
  settledAt: string | null
}

export interface PullReviewRoundMemoryEncoded {
  projectId: string
  volumeId: string
  versionId: string
}

export interface UpdateFindingStatusesRequest {
  repo: string
  prNumber: number
  updates: FindingStatusUpdate[]
}

export interface FindingStatusUpdate {
  findingId: string
  status: "open" | "resolved" | "irrelevant"
  reason?: string
}

export interface capy_ReviewRoundNotFoundEncoded {
  _tag: "capy/ReviewRoundNotFound"
  requestId: string
}

export interface ReviewRoundEncoded {
  approval?: {
  status: "approved" | "withdrawal_pending" | "withdrawn"
  reason: string | null
}
  requestId: string
  skipped: boolean
  skipReason: "unchanged_patch_rebase" | "unchanged_patch_push" | null
  reviewId: string
  threadId: string | null
  repo: string
  prNumber: number
  headSha: string
  baseSha: string
  status: "pending" | "running" | "completed" | "failed" | "stale"
  shadow: boolean
  model: string | null
  effort: "none" | "instant" | "minimal" | "low" | "medium" | "high" | "xhigh" | "max" | "persistent" | null
  tier: "low" | "medium" | "high" | null
  baselineSha: string | null
  title: string | null
  failureReason: string | null
  failureMessage: string | null
  createdAt: string
  settledAt: string | null
  memory: ReviewRoundMemoryEncoded | null
  memoryReason: "no_project" | "several_projects" | "memory_off" | "empty" | "fork" | null
  memorySelection: "index" | "paths" | "select"
  memoryTopics: Array<{
  path: string
  title: string
}>
  findings: ReviewRoundFindingEncoded[]
}

export interface ReviewRoundFindingEncoded {
  id: string
  ruleId: string | null
  memory: ReviewFindingMemoryEncoded | null
  telemetry: {
  window: string | null
  note?: string
} | null
  kind: "issue" | "note"
  severity: "low" | "medium" | "high" | null
  confidence: "confirmed" | "investigate" | null
  category: "bug" | "risk" | "maintainability" | "refactor" | null
  summary: string
  detail: string | null
  suggestion: string | null
  file: string | null
  line: number | null
  startLine: number | null
  files: string[] | null
  status?: "open" | "resolved" | "irrelevant"
  statusSource?: "review" | "jam" | "user"
  statusReason?: string
  githubCommentId?: number | "Infinity" | "-Infinity" | "NaN"
  githubCommentUrl?: string
}

export interface ReviewFindingMemoryEncoded {
  volumeId: string
  versionId: string
  path: string
  title: string
}

export interface ReviewRoundMemoryEncoded {
  projectId: string
  volumeId: string
  versionId: string
}

export interface capy_PaidFeatureUnavailableEncoded {
  _tag: "capy/PaidFeatureUnavailable"
  feature: "small" | "medium" | "large" | "ultra" | "hyper" | "bigguy" | "byok"
}

export interface ReviewStartedEncoded {
  reviewId: string
  requestId: string
  threadId: string
  headSha: string
  adopted: boolean
  sourceRecorded?: boolean
}

export interface StartReviewRequest {
  repo: string
  prNumber: number
  idempotencyKey?: string
  forceRefresh?: boolean
  sourceThreadId?: string
  model?: string
  effort?: "none" | "instant" | "minimal" | "low" | "medium" | "high" | "xhigh" | "max" | "persistent"
  tier?: "low" | "medium" | "high"
  shadow?: boolean
  headSha?: string
  projectId?: string
  memorySelection?: "index" | "paths" | "select"
}

export interface ReviewBillingTransferStateEncoded {
  repo: string
  billingOrgId: string | null
  offer: ReviewBillingTransferOfferEncoded | null
}

export interface ReviewBillingTransferOfferEncoded {
  fromOrgId: string
  toOrgId: string
  createdAt: string
}

export interface ReviewBillingTransferRequest {
  repo: string
}

export interface OfferReviewBillingTransferRequest {
  repo: string
  targetOrgId: string
}

export interface ReviewSettingsEncoded {
  repo: string
  billingOrgId: string | null
  heldByCaller: boolean
  autoReview: "off" | "once" | "always"
  postingThreshold: "low" | "medium" | "high"
  postInvestigate: boolean
  postNotes: boolean
  postStatusCheck: boolean
  projectId: string | null
  memorySelection: "index" | "paths" | "select"
}

export interface ConfigureReviewRequest {
  repo: string
  autoReview?: "off" | "once" | "always"
  postingThreshold?: "low" | "medium" | "high"
  postInvestigate?: boolean
  postNotes?: boolean
  postStatusCheck?: boolean
  projectId?: string
  memorySelection?: "index" | "paths" | "select"
}

export interface capy_StreamUnavailableEncoded {
  _tag: "capy/StreamUnavailable"
}

export interface capy_TaskNotFoundEncoded {
  _tag: "capy/TaskNotFound"
  taskId: string
}

export type StreamEvent = {
  event: "status"
  data: string
} | {
  event: "transcript"
  id?: string
  data: MessageEncoded_1
} | {
  event: "run"
  data: RunFrameEncoded
} | {
  event: "turn"
  data: TurnFrameEncoded
} | {
  event: "assistant"
  data: AssistantFrameEncoded
} | {
  event: "tool_call"
  data: ToolCallFrameEncoded
} | {
  event: "subagent"
  data: SubagentStatusFrameEncoded
} | {
  event: "task"
  data: TaskStatusFrameEncoded
} | {
  event: "heartbeat"
  data: string
} | {
  event: "error"
  data: StreamErrorFrameEncoded
} | {
  event: "done"
  data: string
}

export type StreamErrorFrameEncoded = string

export interface StreamErrorFrame {
  code: "unauthorized" | "forbidden" | "stream_unavailable" | "internal"
  message: string
}

export type TaskStatusFrameEncoded = string

export interface TaskStatusFrame {
  taskId: string
  taskPath: string
  status: "working" | "waiting" | "idle" | "done" | "failed"
  archived: boolean
}

export type SubagentStatusFrameEncoded = string

export interface SubagentStatusFrame {
  subagentId: string
  subagentPath: string
  status: "working" | "waiting" | "idle" | "done" | "failed"
  archived: boolean
}

export type ToolCallFrameEncoded = string

export interface ToolCallFrame {
  callId: string
  name: string
  text: string
}

export type AssistantFrameEncoded = string

export interface AssistantFrame {
  callId: string
  text: string
}

export type TurnFrameEncoded = string

export type TurnFrame = {
  phase: "start"
} | {
  phase: "end"
  outcome: "settled" | "aborted" | "dropped"
}

export type RunFrameEncoded = string

export interface RunFrame {
  phase: "start" | "end"
}

export type MessageEncoded_1 = string

export interface MessageEncoded_2 {
  id: string
  source: "user" | "assistant" | "tool"
  tool?: string
  feedbackRequest?: {
  toolCallId: string
  state: "proposed" | "sent" | "declined"
}
  calls?: Array<{
  tool: string
  durationMs: number | "NaN" | "Infinity" | "-Infinity"
}>
  text: string
  authorName?: string
  sender?: MessageSender
  clientKey?: string
  editOf?: string
  model?: string
  modelDefault?: DefaultedModel
  callId?: string
  attachments?: Array<{
  file: {
  fileId: string
  name: string
  mediaType: string
  sizeBytes: number | "NaN" | "Infinity" | "-Infinity"
  preview?: boolean
  previewBytes?: number | "NaN" | "Infinity" | "-Infinity"
  width?: number | "NaN" | "Infinity" | "-Infinity"
  height?: number | "NaN" | "Infinity" | "-Infinity"
  pageCount?: number
  durationSeconds?: number | "NaN" | "Infinity" | "-Infinity"
  sourcePath?: string
  contentSha?: string
  transcript?: string
}
  title?: string
}>
  references?: Array<{
  location: string
  path: string
  version: string
  title?: string
  sizeBytes?: number | "NaN" | "Infinity" | "-Infinity"
  fileId?: string
  root?: "artifacts"
}>
  createdAt: string
}

export interface DefaultedModel {
  modelId: string
  source: "personal" | "service_user" | "slack" | "linear" | "org" | "platform"
  skipped: ModelDefaultSkip[]
}

export interface MessageSender {
  id: string
  relation: "parent" | "ancestor" | "captain" | "peer"
}

export interface ThreadStatusFrame {
  threadId: string
  status: "working" | "waiting" | "idle" | "failed" | "archived"
}

export interface capy_SubagentNotFoundEncoded {
  _tag: "capy/SubagentNotFound"
  subagentId: string
}

export interface capy_ThreadNotFoundEncoded {
  _tag: "capy/ThreadNotFound"
  threadId: string
}

export interface capy_FileNotFoundEncoded {
  _tag: "capy/FileNotFound"
  fileId: string
}

export interface AttachmentDownloadEncoded {
  url: string
  expiresAt: string
}

export interface ThreadAttachmentPageEncoded {
  items: ThreadAttachmentEncoded[]
  cursor: string | null
  beforeCursor: string | null
}

export interface ThreadAttachmentEncoded {
  id: string
  name: string
  mediaType: string
  sizeBytes: number | "Infinity" | "-Infinity" | "NaN"
  title?: string
  messageId: string
  source: "user" | "assistant"
  createdAt: string
}

export interface FileUploadTargetsEncoded {
  targets: FileUploadTargetEncoded[]
}

export interface FileUploadTargetEncoded {
  fileId: string
  url: string
  expiresAt: string
}

export interface UploadFilesRequest {
  files: Array<{
  name: string
  mediaType: string
  sizeBytes: number
}>
}

export interface capy_DeviceAccessDeniedEncoded {
  _tag: "capy/DeviceAccessDenied"
  deviceId: string
  deviceName: string
  status: "requested" | "denied" | "revoked" | "none"
  held: boolean
}

export interface SendNowOutcomeEncoded {
  outcome: "sent" | "tooLate"
  id?: string
}

export interface CancelMessageOutcomeEncoded {
  outcome: "cancelled" | "tooLate"
}

export interface AdmitReceiptEncoded {
  id: string
  deduped: boolean
}

export interface MessageVersionsEncoded {
  root: string
  versions: MessageVersionEncoded[]
}

export interface MessageVersionEncoded {
  id: string
  text: string
  createdAt: string
  live: boolean
}

export interface capy_EditNotAllowedEncoded {
  _tag: "capy/EditNotAllowed"
  eventId: string
  reason: "not_settled" | "not_author" | "inherited" | "not_version" | "live"
}

export interface ModelSelection_RejectedEncoded {
  _tag: "ModelSelection.Rejected"
  message: string
  candidates: Array<{
  entryId: string
  name: string
  billingLabel: string
}>
  rejection?: "disconnected" | "not_connected"
  modelId?: string
  service?: "codex" | "copilot" | "supergrok" | "claude" | UnsupportedMember
  health?: {
  state: "connected" | "not_connected" | "signed_out" | "disabled" | "usage_exhausted"
  kind: "subscription" | "key"
  provider: string
  action?: "connect" | "reconnect" | "replace_key" | "enable"
  resetsAt?: string
  limitedModel?: string
}
}

export type UnsupportedMember = string

export interface SendMessageRequest {
  text: string
  files?: MessageFile[]
  model?: ModelSelection
  delivery?: "queue" | "steer" | "interrupt"
  clientKey?: string
  editOf?: string
  switchTo?: string
  pullRequestAuthor?: "user" | "capy"
}

export interface ModelSelection {
  modelId: string
  reasoningMode?: "none" | "instant" | "minimal" | "low" | "medium" | "high" | "xhigh" | "max" | "persistent"
  modes?: {
  fast?: boolean
  pro?: boolean
  ultrafast?: boolean
  daybreak?: boolean
}
}

export interface MessageFile {
  fileId: string
  name: string
}

export interface TranscriptPageEncoded {
  items: MessageEncoded[]
  cursor: string | null
  beforeCursor: string | null
}

export interface MessageEncoded {
  id: string
  source: "user" | "assistant" | "tool"
  tool?: string
  feedbackRequest?: {
  toolCallId: string
  state: "proposed" | "sent" | "declined"
}
  calls?: Array<{
  tool: string
  durationMs: number | "Infinity" | "-Infinity" | "NaN"
}>
  text: string
  authorName?: string
  sender?: MessageSender
  clientKey?: string
  editOf?: string
  model?: string
  modelDefault?: DefaultedModel
  callId?: string
  attachments?: Array<{
  file: {
  fileId: string
  name: string
  mediaType: string
  sizeBytes: number | "Infinity" | "-Infinity" | "NaN"
  preview?: boolean
  previewBytes?: number | "Infinity" | "-Infinity" | "NaN"
  width?: number | "Infinity" | "-Infinity" | "NaN"
  height?: number | "Infinity" | "-Infinity" | "NaN"
  pageCount?: number
  durationSeconds?: number | "Infinity" | "-Infinity" | "NaN"
  sourcePath?: string
  contentSha?: string
  transcript?: string
}
  title?: string
}>
  references?: Array<{
  location: string
  path: string
  version: string
  title?: string
  sizeBytes?: number | "Infinity" | "-Infinity" | "NaN"
  fileId?: string
  root?: "artifacts"
}>
  createdAt: string
}

export interface MessagePageEncoded {
  items: MessageEncoded[]
  cursor: string | null
}

export interface TaskEncoded {
  id: string
  threadId: string
  parentId: string
  taskPath: string
  projectId: string | null
  title: string | null
  status: "working" | "waiting" | "idle" | "done" | "failed"
  archived: boolean
  usage: UsageTotalsEncoded
  createdAt: string
  updatedAt: string
  lastActivityAt: string | null
}

export interface UsageTotalsEncoded {
  llmCredits: number | "Infinity" | "-Infinity" | "NaN"
  imageCredits: number | "Infinity" | "-Infinity" | "NaN"
  vmCredits: number | "Infinity" | "-Infinity" | "NaN"
  totalCredits: number | "Infinity" | "-Infinity" | "NaN"
}

export interface TaskPageEncoded {
  items: TaskEncoded[]
  cursor: string | null
}

export interface SubagentEncoded {
  id: string
  threadId: string
  parentId: string
  subagentPath: string
  taskPath: string
  projectId: string | null
  title: string | null
  status: "working" | "waiting" | "idle" | "done" | "failed"
  archived: boolean
  usage: UsageTotalsEncoded
  createdAt: string
  updatedAt: string
  lastActivityAt: string | null
}

export interface SubagentPageEncoded {
  items: SubagentEncoded[]
  cursor: string | null
}

export interface capy_IssueNotFoundEncoded {
  _tag: "capy/IssueNotFound"
}

export interface IssuePrefixEncoded {
  prefix: string | null
  effective: string
}

export interface SetIssuePrefixRequest {
  prefix: string | null
}

export interface IssueLabelListEncoded {
  items: IssueLabelEncoded[]
  cursor?: string
  total?: number
}

export interface IssueLabelEncoded {
  id: string
  name: string
  color: "gray" | "blue" | "purple" | "pink" | "red" | "orange" | "yellow" | "lime" | "green" | UnsupportedMember_12
}

export type UnsupportedMember_12 = string

export interface UpdateIssueLabelRequest {
  name?: string
  color?: "gray" | "blue" | "purple" | "pink" | "red" | "orange" | "yellow" | "lime" | "green"
}

export interface CreateIssueLabelRequest {
  name: string
  color: "gray" | "blue" | "purple" | "pink" | "red" | "orange" | "yellow" | "lime" | "green"
}

export interface IssueStateListEncoded {
  items: IssueStateEncoded[]
}

export interface IssueStateEncoded {
  id: string
  name: string
  type: "open" | "closed" | UnsupportedMember_4
  icon: "dashed" | "empty" | "half" | "progress" | "check" | "x" | "clock" | "hourglass" | "snooze" | "calendar" | "pause" | "hand" | "stop" | "chat" | "question" | "external" | "sleep" | "eye" | "testtube" | "search" | "shield" | "approved" | "pull" | "clipboard" | "code" | "rocket" | "box" | "package" | "flag" | "upload" | "shipping" | "truck" | "parachute" | "bug" | "inbox" | "fire" | "warning" | "alert" | "siren" | "unknown" | "idea" | "circlecheck" | "checkmark" | "inboxdone" | "trophy" | "archive" | "minus" | "ban" | "duplicate" | UnsupportedMember_11
  color: "gray" | "blue" | "purple" | "pink" | "red" | "orange" | "yellow" | "lime" | "green" | UnsupportedMember_12
  isDefault: boolean
}

export type UnsupportedMember_11 = string

export type UnsupportedMember_4 = string

export interface DeleteIssueStateRequest {
  moveTo?: string
}

export interface UpdateIssueStateRequest {
  name?: string
  type?: "open" | "closed"
  icon?: "dashed" | "empty" | "half" | "progress" | "check" | "x" | "clock" | "hourglass" | "snooze" | "calendar" | "pause" | "hand" | "stop" | "chat" | "question" | "external" | "sleep" | "eye" | "testtube" | "search" | "shield" | "approved" | "pull" | "clipboard" | "code" | "rocket" | "box" | "package" | "flag" | "upload" | "shipping" | "truck" | "parachute" | "bug" | "inbox" | "fire" | "warning" | "alert" | "siren" | "unknown" | "idea" | "circlecheck" | "checkmark" | "inboxdone" | "trophy" | "archive" | "minus" | "ban" | "duplicate"
  color?: "gray" | "blue" | "purple" | "pink" | "red" | "orange" | "yellow" | "lime" | "green"
}

export interface ReorderIssueStatesRequest {
  stateIds: string[]
}

export interface CreateIssueStateRequest {
  name: string
  type: "open" | "closed"
  icon: "dashed" | "empty" | "half" | "progress" | "check" | "x" | "clock" | "hourglass" | "snooze" | "calendar" | "pause" | "hand" | "stop" | "chat" | "question" | "external" | "sleep" | "eye" | "testtube" | "search" | "shield" | "approved" | "pull" | "clipboard" | "code" | "rocket" | "box" | "package" | "flag" | "upload" | "shipping" | "truck" | "parachute" | "bug" | "inbox" | "fire" | "warning" | "alert" | "siren" | "unknown" | "idea" | "circlecheck" | "checkmark" | "inboxdone" | "trophy" | "archive" | "minus" | "ban" | "duplicate"
  color: "gray" | "blue" | "purple" | "pink" | "red" | "orange" | "yellow" | "lime" | "green"
}

export interface IssueDetailEncoded {
  id: string
  code: string
  number: number
  projectId: string
  title: string
  state: IssueStateRefEncoded
  priority: "urgent" | "high" | "normal" | "low" | UnsupportedMember_5
  dueAt: string | null
  parentId: string | null
  visibility: "org" | "private" | UnsupportedMember_6
  assignees: IssueActorEncoded[]
  labels: IssueLabelRefEncoded[]
  subIssueCount: number
  closedSubIssueCount: number
  openBlockerCount: number
  createdAt: string
  updatedAt: string
  closedAt: string | null
  description: string
  creator: IssueActorEncoded | null
  parent: IssueEncoded | null
  subIssues: IssueEncoded[]
  pullRequests: IssuePullRequestEncoded[]
  threads: IssueThreadEncoded[]
  files: IssueFileEncoded[]
}

export interface IssueFileEncoded {
  id: string
  name: string
  mediaType: string
  sizeBytes: number
  commentId: string | null
}

export interface IssueThreadEncoded {
  id: string
  code: string | null
}

export interface IssuePullRequestEncoded {
  repoFullName: string
  number: number
  state: "open" | "draft" | "merged" | "closed" | UnsupportedMember_8
}

export type UnsupportedMember_8 = string

export interface IssueEncoded {
  id: string
  code: string
  number: number
  projectId: string
  title: string
  state: IssueStateRefEncoded
  priority: "urgent" | "high" | "normal" | "low" | UnsupportedMember_5
  dueAt: string | null
  parentId: string | null
  visibility: "org" | "private" | UnsupportedMember_6
  assignees: IssueActorEncoded[]
  labels: IssueLabelRefEncoded[]
  subIssueCount: number
  closedSubIssueCount: number
  openBlockerCount: number
  createdAt: string
  updatedAt: string
  closedAt: string | null
}

export interface IssueLabelRefEncoded {
  id: string
  name: string
}

export interface IssueActorEncoded {
  kind: "user" | "thread" | UnsupportedMember_7
  id: string
  code: string | null
}

export type UnsupportedMember_7 = string

export type UnsupportedMember_6 = string

export type UnsupportedMember_5 = string

export interface IssueStateRefEncoded {
  id: string
  name: string
  type: "open" | "closed" | UnsupportedMember_4
}

export interface IssueLinkRequest {
  ref: string
}

export interface UnrelateIssueRequest {
  issue: string
}

export interface RelateIssueRequest {
  relation: "blocked_by" | "blocks" | "related"
  issue: string
}

export interface IssueRelationPageEncoded {
  items: IssueRelationEncoded[]
  total: number
}

export interface IssueRelationEncoded {
  relation: "blocked_by" | "blocks" | "related" | UnsupportedMember_10
  issue: IssueEncoded
}

export type UnsupportedMember_10 = string

export interface IssueTimelineEncoded {
  items: IssueTimelineEventEncoded[]
}

export interface IssueTimelineEventEncoded {
  id: string
  kind: "created" | "status_changed" | "priority_changed" | "assignee_changed" | "title_changed" | "description_edited" | "parent_set" | "sub_issue_added" | "sub_issue_removed" | "linked" | "unlinked" | "visibility_changed" | "state_changed" | UnsupportedMember_9
  actor: IssueActorEncoded | null
  issueCode: string | null
  from?: string
  to?: string
  added?: IssueActorEncoded[]
  removed?: IssueActorEncoded[]
  issue?: string
  relation?: "blocked_by" | "blocks" | "related" | UnsupportedMember_10
  pullRequest?: string
  thread?: IssueThreadEncoded
  createdAt: string
}

export type UnsupportedMember_9 = string

export interface IssueCommentEncoded {
  id: string
  parentCommentId: string | null
  replyToCommentId: string | null
  author: IssueActorEncoded
  body: string
  createdAt: string
  editedAt: string | null
}

export interface CommentIssueRequest {
  body: string
  replyTo?: string
  files?: MessageFile[]
}

export interface IssueCommentListEncoded {
  items: IssueCommentEncoded[]
}

export interface UpdateIssueRequest {
  title?: string
  description?: string
  stateId?: string
  priority?: "urgent" | "high" | "normal" | "low"
  dueAt?: string
  assignees?: IssueAssigneeInput[]
  parent?: string
  labelIds?: string[]
  visibility?: "org" | "private"
  files?: MessageFile[]
}

export interface IssueAssigneeInput {
  kind: "user" | "thread"
  id: string
}

export interface capy_ProjectNotFoundEncoded {
  _tag: "capy/ProjectNotFound"
  projectId: string
}

export interface CreateIssueRequest {
  projectId: string
  title: string
  description?: string
  stateId?: string
  priority?: "urgent" | "high" | "normal" | "low"
  dueAt?: string
  assignees?: IssueAssigneeInput[]
  parent?: string
  labelIds?: string[]
  visibility?: "org" | "private"
  createdAt?: string
  updatedAt?: string
  files?: MessageFile[]
}

export interface IssuePageEncoded {
  items: IssueEncoded[]
  cursor: string | null
}

export interface FileThreadsResultEncoded {
  outcomes: ThreadOutcomeEncoded[]
}

export interface ThreadOutcomeEncoded {
  threadId: string
  outcome: "ok" | "not_found" | "not_allowed"
}

export interface PinThreadsRequest {
  threadIds: string[]
  userId?: string
}

export interface capy_ThreadOrganizationNotFoundEncoded {
  _tag: "capy/ThreadOrganizationNotFound"
}

export interface FileThreadsRequest {
  threadIds: string[]
}

export interface FolderThreadPage {
  items: ThreadEncoded[]
  cursor: string | null
}

export interface ThreadEncoded {
  id: string
  projectId: string | null
  authorId: string | null
  previousAuthorId: string | null
  title: string | null
  titleCustom: boolean
  status: "working" | "waiting" | "idle" | "failed" | "archived"
  archived: boolean
  lastModelId: string | null
  modelDefault?: DefaultedModel
  queuedAt: string | null
  linearIssue: ThreadLinearIssue | null
  pullRequestAuthor: "user" | "capy" | null
  usage: UsageTotalsEncoded
  createdAt: string
  updatedAt: string
  lastActivityAt: string | null
  hasUnreads: boolean
  mentionCount: number
  owed: boolean
  needsYou?: boolean
  ask?: ThreadAsk
  crewNeedsYou?: number
  participated?: boolean
  crewMentionCount?: number
  captain?: ThreadCaptain
  crewCount?: number
  member: boolean
  subscribed?: boolean
  personal?: boolean
  dock?: string
  visibility?: "org" | "private"
}

export interface ThreadCaptain {
  jamId: string
  name: string
  avatar: CaptainAvatar
}

export interface CaptainAvatar {
  kind: "preset" | "emoji"
  value: string
  background: string
  image?: string
  library?: string
}

export interface ThreadAsk {
  key: string
  kind: "conversation" | "environment" | "mcp" | "credits" | "desktop" | "feedback" | "terminal"
  requestKind?: "conversation" | "environment" | "mcp" | "credits" | "desktop" | "feedback" | "terminal" | "explore" | "device_message" | "device_execution" | "computer_use" | "slack_user_read" | UnsupportedMember_1
  text: string | null
  causeKey: string | null
}

export type UnsupportedMember_1 = string

export interface ThreadLinearIssue {
  key: string
  url: string | null
}

export interface FolderListEncoded {
  items: FolderEncoded[]
}

export interface FolderEncoded {
  id: string
  name: string | null
  kind: "pinned" | "custom"
  visibility: "private" | "shared"
  section: "threads" | "captains"
  createdAt: string
  updatedAt: string
}

export interface capy_DocksDisabledEncoded {
  _tag: "capy/DocksDisabled"
}

export interface PublicDockListEncoded {
  docks: PublicDockEncoded[]
  pools?: PublicDockPoolEncoded[]
}

export interface PublicDockPoolEncoded {
  id: string
  name: string
  dockIds: string[]
  onlineCount: number
  default: boolean
}

export interface PublicDockEncoded {
  id: string
  name: string
  poolId?: string
  state: "added" | "connected" | "verified" | "revoked"
  online: boolean
  available: boolean
  paused: boolean
  verified: boolean
  sources: Array<"member" | "crew" | "agent" | "automation_schedule" | "automation_event" | "api" | "review" | "review_fork" | "setup" | UnsupportedMember_2>
  previews: boolean
  docker?: "off" | "sysbox" | "privileged" | UnsupportedMember_3
  maxSandboxes: number | null
  default: boolean
}

export type UnsupportedMember_3 = string

export type UnsupportedMember_2 = string

export interface CaptainDigestEncoded {
  path: "DIGEST.md" | "ONGOING.md" | "NOTES.md" | null
  markdown: string | null
  updatedAt: string | null
}

export interface capy_CrewRefusedEncoded {
  _tag: "capy/CrewRefused"
  reason: CrewRefusal
  message: string
  confirmable: boolean
}

export type CrewRefusal = "not_found" | "cross_org" | "not_root" | "captain" | "archived" | "related" | "owner_outside" | "widening" | "narrowing" | "cross_project" | "device_access" | "moved" | "not_in_crew"

export interface AddCrewThreadRequest {
  threadId: string
  confirmAccess?: boolean
}

export interface CrewListEncoded {
  items: ThreadEncoded[]
}

export interface CaptainEncoded {
  id: string
  projectId: string | null
  authorId: string | null
  previousAuthorId: string | null
  title: string | null
  titleCustom: boolean
  status: "working" | "waiting" | "idle" | "failed" | "archived"
  archived: boolean
  lastModelId: string | null
  modelDefault?: DefaultedModel
  queuedAt: string | null
  linearIssue: ThreadLinearIssue | null
  pullRequestAuthor: "user" | "capy" | null
  usage: UsageTotalsEncoded
  createdAt: string
  updatedAt: string
  lastActivityAt: string | null
  hasUnreads: boolean
  mentionCount: number
  owed: boolean
  needsYou?: boolean
  ask?: ThreadAsk
  crewNeedsYou?: number
  participated?: boolean
  crewMentionCount?: number
  captain?: ThreadCaptain
  crewCount?: number
  member: boolean
  subscribed?: boolean
  personal?: boolean
  dock?: string
  visibility?: "org" | "private"
  name: string
  avatar: CaptainAvatar
  description: string | null
}

export interface CreateCaptainRequest {
  requestId: string
  projectId?: string
  name: string
  brief?: string
  model?: ModelSelection
  avatar?: CaptainAvatar
  authorId?: string
}

export interface CaptainListEncoded {
  items: CaptainEncoded[]
  cursor: string | null
}

export interface ReadThreadRequest {
  eventId: string
}

export interface capy_DockRefusedEncoded {
  _tag: "capy/DockRefused"
  dockId: DockTargetId
  reason: "offline" | "unverified" | "paused" | "revoked" | "source_not_allowed" | "project_not_allowed" | "consent_required" | "cloud_not_allowed" | "dock_full"
  message: string
}

export type DockTargetId = string

export interface AttachThreadProjectRequest {
  projectId: string
}

export interface RenameThreadRequest {
  title: string | null
}

export interface capy_ConflictEncoded {
  _tag: "capy/Conflict"
  message: string
}

export interface ThreadArchivedEncoded {
  id: string
  projectId: string | null
  authorId: string | null
  previousAuthorId: string | null
  title: string | null
  titleCustom: boolean
  status: "working" | "waiting" | "idle" | "failed" | "archived"
  archived: boolean
  lastModelId: string | null
  modelDefault?: DefaultedModel
  queuedAt: string | null
  linearIssue: ThreadLinearIssue | null
  pullRequestAuthor: "user" | "capy" | null
  usage: UsageTotalsEncoded
  createdAt: string
  updatedAt: string
  lastActivityAt: string | null
  hasUnreads: boolean
  mentionCount: number
  owed: boolean
  needsYou?: boolean
  ask?: ThreadAsk
  crewNeedsYou?: number
  participated?: boolean
  crewMentionCount?: number
  captain?: ThreadCaptain
  crewCount?: number
  member: boolean
  subscribed?: boolean
  personal?: boolean
  dock?: string
  visibility?: "org" | "private"
  automation: PausedAutomation | null
}

export interface PausedAutomation {
  id: string
  name: string
}

export interface capy_DockNotFoundEncoded {
  _tag: "capy/DockNotFound"
  dockId: DockTargetId
}

export interface CreateThreadRequest {
  requestId: string
  projectId?: string
  title?: string
  message: string
  environmentVariables?: EnvironmentVariableWrite[]
  model?: ModelSelection
  machineSize?: "small" | "medium" | "large" | "ultra" | "hyper" | "bigguy"
  device?: DeviceTarget
  dock?: DockTargetId
  authorId?: string
  visibility?: "org" | "private"
  personal?: boolean
  pullRequestAuthor?: "user" | "capy"
  captainId?: string
}

export interface DeviceTarget {
  deviceId: string
  workspace: {
  kind: "linked"
  root: string
  roots?: Record<string, string>
} | {
  kind: "worktree"
  base?: Record<string, string>
  repos?: string[]
  startFromOrigin?: boolean
  root?: string
}
}

export interface EnvironmentVariableWrite {
  name: string
  value: string
  description?: string
}

export interface ThreadPageEncoded {
  items: ThreadEncoded[]
  cursor: string | null
}

export interface EnvironmentVariableListEncoded {
  items: EnvironmentVariableEncoded[]
}

export interface EnvironmentVariableEncoded {
  name: string
  description: string | null
  updatedAt: string
}

export interface DeleteEnvironmentVariablesRequest {
  names: string[]
}

export interface SetEnvironmentVariablesRequest {
  entries: Array<{
  name: string
  value: string
  description?: string
}>
}

export interface ProjectEncoded {
  id: string
  name: string
  description: string | null
  code: string
  visibility: "org" | "private"
  repos: ProjectRepoEncoded[]
  createdAt: string
  updatedAt: string
}

export interface ProjectRepoEncoded {
  repoFullName: string
  baseBranch: string
  mode: "primary" | "lazy"
}

export interface ProjectListEncoded {
  items: ProjectEncoded[]
}

export interface capy_AutomationNotFoundEncoded {
  _tag: "capy/AutomationNotFound"
  automationId: string
}

export interface AutomationEncoded {
  id: string
  projectId: string
  name: string
  description: string | null
  prompt: string
  triggers: Array<{
  type: "schedule"
  cron: string
  timezone: string
} | {
  type: "github"
  event: "draft_opened" | "pull_request_opened" | "pull_request_pushed" | "pull_request_merged" | "comment" | "branch_push" | "label_change" | "checks" | "issue_comment" | "pull_request_review_comment" | "pull_request_review_submitted" | "pull_request_review_thread" | "workflow_run"
  conditions?: {
  repositories?: string[]
  branches?: string[]
  head_branches?: string[]
  authors?: string[]
  labels?: string[]
  states?: Array<"open" | "draft" | "closed" | "merged">
  actions?: string[]
  conclusions?: string[]
  workflows?: string[]
  check_names?: string[]
  review_states?: string[]
  actors?: string[]
}
  run_when?: string
} | {
  type: "slack"
  event: "message" | "reaction" | "channel_created"
  conditions?: {
  workspaces?: string[]
  channels?: string[]
  threads?: string[]
  users?: string[]
  actors?: string[]
  reactions?: string[]
  messages?: string[]
  message_placements?: Array<"top_level" | "reply">
  message_types?: Array<"human" | "bot">
  include_bots?: boolean
  grouping_window_seconds?: number
  contains?: string[]
  excludes?: string[]
  regex?: string
}
  run_when?: string
  ack_reaction?: string
} | {
  type: "sentry"
  event: "issue_lifecycle" | "any_issue" | "event_alert"
  conditions?: {
  projects?: string[]
  levels?: string[]
  actions?: string[]
}
  run_when?: string
} | {
  type: "linear"
  event: "issue_created" | "status_changed" | "end_cycle"
  conditions?: {
  workspaces?: string[]
  teams?: string[]
  projects?: string[]
  statuses?: string[]
  from_statuses?: string[]
  status_transitions?: string[]
  priorities?: string[]
  actors?: string[]
  labels?: string[]
  assignees?: string[]
  cycles?: string[]
}
  run_when?: string
} | {
  type: "incoming_webhook"
  coalescing?: WebhookCoalescing
  conditions?: {
  contains?: string[]
  excludes?: string[]
  regex?: string
}
  run_when?: string
} | {
  type: "on_demand"
}>
  model: ModelSelection | null
  repos: Array<{
  repo: string
  branch: string
}>
  threadMode: "new" | "single"
  slackImpersonation: boolean
  quietSlackPosts: boolean
  singleJamId: string | null
  mcpOverrides: {
  enabled_server_keys?: string[]
  disabled_server_keys?: string[]
} | null
  maxRunsPerDay: number | null
  machineSize: "small" | "medium" | "large" | "ultra" | "hyper" | "bigguy" | null
  dock?: DockTargetId
  organize: {
  pin?: boolean
  folders?: string[]
  tags?: string[]
} | null
  enabled: boolean
  deleted: boolean
  disabledReason: "run_as_unavailable" | "standing_thread_archived" | null
  runAsKind: "human" | "service"
  runAsId: string
  runCount: number
  lastTriggeredAt: string | null
  nextRunAt?: string
  createdAt: string
  updatedAt: string
}

export interface WebhookCoalescing {
  rules: WebhookGroupRule[]
  max_events: number
  max_wait_seconds: number
  quiet_period_seconds?: number
}

export interface WebhookGroupRule {
  when?: WebhookRuleCondition[]
  group_by: "all" | WebhookGroupSelector[]
}

export type WebhookGroupSelector = {
  body_pointer: string
} | {
  header: string
}

export type WebhookRuleCondition = {
  body_pointer: string
  equals: string
} | {
  header: string
  equals: string
}

export interface AutomationRunEncoded {
  id: string
  automationId: string
  status: "queued" | "running" | "completed" | "failed" | "skipped" | "cancelled"
  jamId: string | null
  failure: string | null
  startedAt: string | null
  completedAt: string | null
  createdAt: string
}

export interface AutomationRunPageEncoded {
  items: AutomationRunEncoded[]
}

export interface TriggerAutomationRequest {
  requestId: string
}

export interface AutomationWebhookRotatedEncoded {
  webhookUrl: string
}

export interface AutomationCreatedEncoded {
  id: string
  projectId: string
  name: string
  description: string | null
  prompt: string
  triggers: Array<{
  type: "schedule"
  cron: string
  timezone: string
} | {
  type: "github"
  event: "draft_opened" | "pull_request_opened" | "pull_request_pushed" | "pull_request_merged" | "comment" | "branch_push" | "label_change" | "checks" | "issue_comment" | "pull_request_review_comment" | "pull_request_review_submitted" | "pull_request_review_thread" | "workflow_run"
  conditions?: {
  repositories?: string[]
  branches?: string[]
  head_branches?: string[]
  authors?: string[]
  labels?: string[]
  states?: Array<"open" | "draft" | "closed" | "merged">
  actions?: string[]
  conclusions?: string[]
  workflows?: string[]
  check_names?: string[]
  review_states?: string[]
  actors?: string[]
}
  run_when?: string
} | {
  type: "slack"
  event: "message" | "reaction" | "channel_created"
  conditions?: {
  workspaces?: string[]
  channels?: string[]
  threads?: string[]
  users?: string[]
  actors?: string[]
  reactions?: string[]
  messages?: string[]
  message_placements?: Array<"top_level" | "reply">
  message_types?: Array<"human" | "bot">
  include_bots?: boolean
  grouping_window_seconds?: number
  contains?: string[]
  excludes?: string[]
  regex?: string
}
  run_when?: string
  ack_reaction?: string
} | {
  type: "sentry"
  event: "issue_lifecycle" | "any_issue" | "event_alert"
  conditions?: {
  projects?: string[]
  levels?: string[]
  actions?: string[]
}
  run_when?: string
} | {
  type: "linear"
  event: "issue_created" | "status_changed" | "end_cycle"
  conditions?: {
  workspaces?: string[]
  teams?: string[]
  projects?: string[]
  statuses?: string[]
  from_statuses?: string[]
  status_transitions?: string[]
  priorities?: string[]
  actors?: string[]
  labels?: string[]
  assignees?: string[]
  cycles?: string[]
}
  run_when?: string
} | {
  type: "incoming_webhook"
  coalescing?: WebhookCoalescing
  conditions?: {
  contains?: string[]
  excludes?: string[]
  regex?: string
}
  run_when?: string
} | {
  type: "on_demand"
}>
  model: ModelSelection | null
  repos: Array<{
  repo: string
  branch: string
}>
  threadMode: "new" | "single"
  slackImpersonation: boolean
  quietSlackPosts: boolean
  singleJamId: string | null
  mcpOverrides: {
  enabled_server_keys?: string[]
  disabled_server_keys?: string[]
} | null
  maxRunsPerDay: number | null
  machineSize: "small" | "medium" | "large" | "ultra" | "hyper" | "bigguy" | null
  dock?: DockTargetId
  organize: {
  pin?: boolean
  folders?: string[]
  tags?: string[]
} | null
  enabled: boolean
  deleted: boolean
  disabledReason: "run_as_unavailable" | "standing_thread_archived" | null
  runAsKind: "human" | "service"
  runAsId: string
  runCount: number
  lastTriggeredAt: string | null
  nextRunAt?: string
  createdAt: string
  updatedAt: string
  webhookUrl: string | null
}

export interface UpdateAutomationRequest {
  name?: string
  description?: string
  prompt?: string
  triggers?: Array<{
  type: "schedule"
  cron: string
  timezone: string
} | {
  type: "github"
  event: "draft_opened" | "pull_request_opened" | "pull_request_pushed" | "pull_request_merged" | "comment" | "branch_push" | "label_change" | "checks" | "issue_comment" | "pull_request_review_comment" | "pull_request_review_submitted" | "pull_request_review_thread" | "workflow_run"
  conditions?: {
  repositories?: string[]
  branches?: string[]
  head_branches?: string[]
  authors?: string[]
  labels?: string[]
  states?: Array<"open" | "draft" | "closed" | "merged">
  actions?: string[]
  conclusions?: string[]
  workflows?: string[]
  check_names?: string[]
  review_states?: string[]
  actors?: string[]
}
  run_when?: string
} | {
  type: "slack"
  event: "message" | "reaction" | "channel_created"
  conditions?: {
  workspaces?: string[]
  channels?: string[]
  threads?: string[]
  users?: string[]
  actors?: string[]
  reactions?: string[]
  messages?: string[]
  message_placements?: Array<"top_level" | "reply">
  message_types?: Array<"human" | "bot">
  include_bots?: boolean
  grouping_window_seconds?: number
  contains?: string[]
  excludes?: string[]
  regex?: string
}
  run_when?: string
  ack_reaction?: string
} | {
  type: "sentry"
  event: "issue_lifecycle" | "any_issue" | "event_alert"
  conditions?: {
  projects?: string[]
  levels?: string[]
  actions?: string[]
}
  run_when?: string
} | {
  type: "linear"
  event: "issue_created" | "status_changed" | "end_cycle"
  conditions?: {
  workspaces?: string[]
  teams?: string[]
  projects?: string[]
  statuses?: string[]
  from_statuses?: string[]
  status_transitions?: string[]
  priorities?: string[]
  actors?: string[]
  labels?: string[]
  assignees?: string[]
  cycles?: string[]
}
  run_when?: string
} | {
  type: "incoming_webhook"
  coalescing?: WebhookCoalescing
  conditions?: {
  contains?: string[]
  excludes?: string[]
  regex?: string
}
  run_when?: string
} | {
  type: "on_demand"
}>
  model?: ModelSelection
  repos?: Array<{
  repo: string
  branch: string
}>
  threadMode?: "new" | "single"
  slackImpersonation?: boolean
  quietSlackPosts?: boolean
  singleJamId?: string
  maxRunsPerDay?: number
  machineSize?: "small" | "medium" | "large" | "ultra" | "hyper" | "bigguy"
  dock?: DockTargetId
  organize?: {
  pin?: boolean
  folders?: string[]
  tags?: string[]
}
  runAs?: {
  kind: "human"
  user_id?: string
} | {
  kind: "service"
  service_user_id: string
}
}

export interface CreateAutomationRequest {
  requestId: string
  projectId: string
  name: string
  description?: string
  prompt: string
  triggers: Array<{
  type: "schedule"
  cron: string
  timezone: string
} | {
  type: "github"
  event: "draft_opened" | "pull_request_opened" | "pull_request_pushed" | "pull_request_merged" | "comment" | "branch_push" | "label_change" | "checks" | "issue_comment" | "pull_request_review_comment" | "pull_request_review_submitted" | "pull_request_review_thread" | "workflow_run"
  conditions?: {
  repositories?: string[]
  branches?: string[]
  head_branches?: string[]
  authors?: string[]
  labels?: string[]
  states?: Array<"open" | "draft" | "closed" | "merged">
  actions?: string[]
  conclusions?: string[]
  workflows?: string[]
  check_names?: string[]
  review_states?: string[]
  actors?: string[]
}
  run_when?: string
} | {
  type: "slack"
  event: "message" | "reaction" | "channel_created"
  conditions?: {
  workspaces?: string[]
  channels?: string[]
  threads?: string[]
  users?: string[]
  actors?: string[]
  reactions?: string[]
  messages?: string[]
  message_placements?: Array<"top_level" | "reply">
  message_types?: Array<"human" | "bot">
  include_bots?: boolean
  grouping_window_seconds?: number
  contains?: string[]
  excludes?: string[]
  regex?: string
}
  run_when?: string
  ack_reaction?: string
} | {
  type: "sentry"
  event: "issue_lifecycle" | "any_issue" | "event_alert"
  conditions?: {
  projects?: string[]
  levels?: string[]
  actions?: string[]
}
  run_when?: string
} | {
  type: "linear"
  event: "issue_created" | "status_changed" | "end_cycle"
  conditions?: {
  workspaces?: string[]
  teams?: string[]
  projects?: string[]
  statuses?: string[]
  from_statuses?: string[]
  status_transitions?: string[]
  priorities?: string[]
  actors?: string[]
  labels?: string[]
  assignees?: string[]
  cycles?: string[]
}
  run_when?: string
} | {
  type: "incoming_webhook"
  coalescing?: WebhookCoalescing
  conditions?: {
  contains?: string[]
  excludes?: string[]
  regex?: string
}
  run_when?: string
} | {
  type: "on_demand"
}>
  model?: ModelSelection_1
  repos?: Array<{
  repo: string
  branch: string
}>
  threadMode?: "new" | "single"
  slackImpersonation?: boolean
  quietSlackPosts?: boolean
  singleJamId?: string
  maxRunsPerDay?: number
  machineSize?: "small" | "medium" | "large" | "ultra" | "hyper" | "bigguy"
  dock?: DockTargetId
  organize?: {
  pin?: boolean
  folders?: string[]
  tags?: string[]
}
  runAs?: {
  kind: "human"
  user_id?: string
} | {
  kind: "service"
  service_user_id: string
}
  enabled?: boolean
}

export interface ModelSelection_1 {
  modelId: string
  reasoningMode?: "none" | "instant" | "minimal" | "low" | "medium" | "high" | "xhigh" | "max" | "persistent"
  modes?: {
  fast?: boolean
  pro?: boolean
  ultrafast?: boolean
  daybreak?: boolean
}
}

export interface AutomationPageEncoded {
  items: AutomationEncoded[]
  cursor: string | null
}

export interface AutomationWebhookBatchEncoded {
  id: string
  automationId: string
  triggerId: string
  status: WebhookBatchStatus
  group: WebhookBatchGroupValue[]
  eventCount: number
  byteCount: number
  firstEventAt: string
  lastEventAt: string
  dispatchAfter: string
  maxEvents: number
  maxWaitSeconds: number
  quietPeriodSeconds: number | null
  closedAt: string | null
  reason: WebhookBatchReason | null
  runId: string | null
  runStatus: "queued" | "running" | "completed" | "failed" | "skipped" | "cancelled" | null
  jamId: string | null
  failure: string | null
}

export type WebhookBatchReason = "count" | "quiet" | "max_wait" | "bytes" | "manual" | "cancelled" | "configuration_changed" | "disabled" | "project_deleted"

export type WebhookBatchGroupValue = string | number | boolean

export type WebhookBatchStatus = "collecting" | "queued" | "cancelled"

export interface AutomationWebhookBatchPageEncoded {
  items: AutomationWebhookBatchEncoded[]
  cursor: WebhookBatchCursorEncoded | null
}

export type WebhookBatchCursorEncoded = string
