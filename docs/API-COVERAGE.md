# API coverage

Generated from Capy API 1.0.0 — 122 operations across 19 groups.

Every row below is callable three ways: `api.<group>.<verb>()` in the app, `ops.call('<id>')` anywhere, and `capy-build call <id>` in the terminal.

## attachments (2)

| Operation | Method | Path |
| --- | --- | --- |
| `attachments.download` | GET | `/threads/{threadId}/attachments/{fileId}/download` |
| `attachments.list` | GET | `/threads/{threadId}/attachments` |

## automations (15)

| Operation | Method | Path |
| --- | --- | --- |
| `automations.cancelBatch` | POST | `/automations/{automationId}/batches/{batchId}/cancel` |
| `automations.cancelRun` | POST | `/automations/{automationId}/runs/{runId}/cancel` |
| `automations.create` | POST | `/automations` |
| `automations.delete` | POST | `/automations/{automationId}/delete` |
| `automations.disable` | POST | `/automations/{automationId}/disable` |
| `automations.enable` | POST | `/automations/{automationId}/enable` |
| `automations.flushBatch` | POST | `/automations/{automationId}/batches/{batchId}/flush` |
| `automations.get` | GET | `/automations/{automationId}` |
| `automations.list` | GET | `/automations` |
| `automations.listBatches` | GET | `/automations/{automationId}/batches` |
| `automations.listRuns` | GET | `/automations/{automationId}/runs` |
| `automations.restore` | POST | `/automations/{automationId}/restore` |
| `automations.rotateWebhook` | POST | `/automations/{automationId}/webhook/rotate` |
| `automations.trigger` | POST | `/automations/{automationId}/trigger` |
| `automations.update` | PATCH | `/automations/{automationId}` |

## captains (7)

| Operation | Method | Path |
| --- | --- | --- |
| `captains.addCrew` | POST | `/captains/{captainId}/crew` |
| `captains.create` | POST | `/captains` |
| `captains.crew` | GET | `/captains/{captainId}/crew` |
| `captains.digest` | GET | `/captains/{captainId}/digest` |
| `captains.get` | GET | `/captains/{captainId}` |
| `captains.list` | GET | `/captains` |
| `captains.removeCrew` | DELETE | `/captains/{captainId}/crew/{threadId}` |

## docks (1)

| Operation | Method | Path |
| --- | --- | --- |
| `docks.list` | GET | `/docks` |

## files (1)

| Operation | Method | Path |
| --- | --- | --- |
| `files.upload` | POST | `/files` |

## folders (6)

| Operation | Method | Path |
| --- | --- | --- |
| `folders.file` | POST | `/folders/{folderId}/threads` |
| `folders.list` | GET | `/folders` |
| `folders.threads` | GET | `/folders/{folderId}/threads` |
| `folders.unfile` | DELETE | `/folders/{folderId}/threads` |
| `threads.pin` | POST | `/threads/pin` |
| `threads.unpin` | POST | `/threads/unpin` |

## issues (25)

| Operation | Method | Path |
| --- | --- | --- |
| `issues.comment` | POST | `/issues/{code}/comments` |
| `issues.comments` | GET | `/issues/{code}/comments` |
| `issues.create` | POST | `/issues` |
| `issues.createLabel` | POST | `/issue-labels` |
| `issues.createState` | POST | `/issue-states` |
| `issues.deleteLabel` | DELETE | `/issue-labels/{labelId}` |
| `issues.deleteState` | DELETE | `/issue-states/{stateId}` |
| `issues.fileDownload` | GET | `/issues/{code}/files/{fileId}/download` |
| `issues.get` | GET | `/issues/{code}` |
| `issues.labels` | GET | `/issue-labels` |
| `issues.link` | POST | `/issues/{code}/links` |
| `issues.list` | GET | `/issues` |
| `issues.prefix` | GET | `/issue-prefix` |
| `issues.relate` | POST | `/issues/{code}/relations` |
| `issues.relations` | GET | `/issues/{code}/relations` |
| `issues.reorderStates` | PUT | `/issue-states/order` |
| `issues.setDefaultState` | PUT | `/issue-states/{stateId}/default` |
| `issues.setPrefix` | PUT | `/issue-prefix` |
| `issues.states` | GET | `/issue-states` |
| `issues.timeline` | GET | `/issues/{code}/timeline` |
| `issues.unlink` | DELETE | `/issues/{code}/links` |
| `issues.unrelate` | DELETE | `/issues/{code}/relations` |
| `issues.update` | PATCH | `/issues/{code}` |
| `issues.updateLabel` | PATCH | `/issue-labels/{labelId}` |
| `issues.updateState` | PATCH | `/issue-states/{stateId}` |

## messages (6)

| Operation | Method | Path |
| --- | --- | --- |
| `messages.cancel` | POST | `/threads/{threadId}/messages/{eventId}/cancel` |
| `messages.interrupt` | POST | `/threads/{threadId}/interrupt` |
| `messages.list` | GET | `/threads/{threadId}/messages` |
| `messages.send` | POST | `/threads/{threadId}/message` |
| `messages.sendNow` | POST | `/threads/{threadId}/messages/{eventId}/send-now` |
| `messages.versions` | GET | `/threads/{threadId}/messages/{eventId}/versions` |

## models (1)

| Operation | Method | Path |
| --- | --- | --- |
| `models.list` | GET | `/models` |

## projects (5)

| Operation | Method | Path |
| --- | --- | --- |
| `projects.deleteEnvironmentVariables` | DELETE | `/projects/{projectId}/environment-variables` |
| `projects.get` | GET | `/projects/{projectId}` |
| `projects.list` | GET | `/projects` |
| `projects.listEnvironmentVariables` | GET | `/projects/{projectId}/environment-variables` |
| `projects.setEnvironmentVariables` | PUT | `/projects/{projectId}/environment-variables` |

## reviewFilters (8)

| Operation | Method | Path |
| --- | --- | --- |
| `reviewFilters.createIgnorePaths` | POST | `/review-filters/ignore-paths` |
| `reviewFilters.createRule` | POST | `/review-filters/rules` |
| `reviewFilters.deleteIgnorePaths` | DELETE | `/review-filters/ignore-paths/{id}` |
| `reviewFilters.deleteRule` | DELETE | `/review-filters/rules/{id}` |
| `reviewFilters.listIgnorePaths` | GET | `/review-filters/ignore-paths` |
| `reviewFilters.listRules` | GET | `/review-filters/rules` |
| `reviewFilters.updateIgnorePaths` | PATCH | `/review-filters/ignore-paths/{id}` |
| `reviewFilters.updateRule` | PATCH | `/review-filters/rules/{id}` |

## reviewRules (5)

| Operation | Method | Path |
| --- | --- | --- |
| `reviewRules.create` | POST | `/review-rules` |
| `reviewRules.get` | GET | `/review-rules/{id}` |
| `reviewRules.list` | GET | `/review-rules` |
| `reviewRules.remove` | DELETE | `/review-rules/{id}` |
| `reviewRules.update` | PATCH | `/review-rules/{id}` |

## reviews (11)

| Operation | Method | Path |
| --- | --- | --- |
| `reviews.acceptBillingTransfer` | POST | `/review-billing-transfer/accept` |
| `reviews.billingTransfer` | GET | `/review-billing-transfer` |
| `reviews.cancelBillingTransfer` | POST | `/review-billing-transfer/cancel` |
| `reviews.configure` | PUT | `/review-settings` |
| `reviews.declineBillingTransfer` | POST | `/review-billing-transfer/decline` |
| `reviews.offerBillingTransfer` | POST | `/review-billing-transfer/offer` |
| `reviews.pull` | GET | `/reviews/pulls` |
| `reviews.round` | GET | `/reviews/rounds/{requestId}` |
| `reviews.settings` | GET | `/review-settings` |
| `reviews.start` | POST | `/reviews` |
| `reviews.updateFindingStatuses` | POST | `/reviews/findings/status` |

## streams (3)

| Operation | Method | Path |
| --- | --- | --- |
| `streams.subagent` | GET | `/subagents/{subagentId}/stream` |
| `streams.task` | GET | `/tasks/{taskId}/stream` |
| `streams.thread` | GET | `/threads/{threadId}/stream` |

## subagents (3)

| Operation | Method | Path |
| --- | --- | --- |
| `subagents.get` | GET | `/subagents/{subagentId}` |
| `subagents.list` | GET | `/threads/{threadId}/subagents` |
| `subagents.messages` | GET | `/subagents/{subagentId}/messages` |

## tasks (3)

| Operation | Method | Path |
| --- | --- | --- |
| `tasks.get` | GET | `/tasks/{taskId}` |
| `tasks.list` | GET | `/threads/{threadId}/tasks` |
| `tasks.messages` | GET | `/tasks/{taskId}/messages` |

## threads (16)

| Operation | Method | Path |
| --- | --- | --- |
| `threads.archive` | POST | `/threads/{threadId}/archive` |
| `threads.attachProject` | PUT | `/threads/{threadId}/project` |
| `threads.create` | POST | `/threads` |
| `threads.detachProject` | DELETE | `/threads/{threadId}/project` |
| `threads.get` | GET | `/threads/{threadId}` |
| `threads.join` | POST | `/threads/{threadId}/join` |
| `threads.leave` | POST | `/threads/{threadId}/leave` |
| `threads.list` | GET | `/threads` |
| `threads.read` | PUT | `/threads/{threadId}/read` |
| `threads.regenerateTitle` | POST | `/threads/{threadId}/regenerate-title` |
| `threads.rename` | PATCH | `/threads/{threadId}` |
| `threads.subscribe` | POST | `/threads/{threadId}/subscribe` |
| `threads.takeover` | POST | `/threads/{threadId}/takeover` |
| `threads.unarchive` | POST | `/threads/{threadId}/unarchive` |
| `threads.unread` | PUT | `/threads/{threadId}/unread` |
| `threads.unsubscribe` | POST | `/threads/{threadId}/unsubscribe` |

## usage (3)

| Operation | Method | Path |
| --- | --- | --- |
| `usage.balance` | GET | `/usage/balance` |
| `usage.get` | GET | `/usage` |
| `usage.series` | GET | `/usage/series` |

## users (1)

| Operation | Method | Path |
| --- | --- | --- |
| `users.list` | GET | `/users` |
