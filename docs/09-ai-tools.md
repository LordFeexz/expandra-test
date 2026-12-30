# Function contracts

Server binds actor, group, agent and run. Reject extra keys. Parse complete JSON asynchronously with strict Zod schemas. IDs below are room-scoped. Bound lists and text sizes. Return structured results with IDs, versions and errors.

| Function | Arguments | Result |
|---|---|---|
| list_members | query? | active IDs and names |
| search_messages | query, before?, limit? | snippets and message IDs |
| summarize_chats | from?, through? | summary and covered range |
| list_tasks | status?, assigneeId?, priority? | tasks with versions |
| get_task | id | task and links |
| list_artifacts | query? | heads |
| get_artifact | id, version? | scoped revision |
| create_tasks | items[{title, description?, assigneeId?, dueDate?, priority?, status?}] | proposed new tasks |
| assign_tasks | items[{id, version, assigneeId or null}] | reassignment diff |
| update_tasks | items[{id, version, patch}] | field diff |
| delete_tasks | items[{id, version}] | removal list |
| create_artifact | title, markdown | draft |
| update_artifact | id, baseVersion, title, markdown | replacement diff |
| delete_artifact | id, baseVersion | removal preview |

First seven are reads. Gate by capabilities. Only authorized mutations enter review. Normalize due dates to YYYY-MM-DD, priority low/medium/high and status todo/in_progress/done. Source message comes from the run. Creation may include assignment directly.

## Approval transaction
1. Resolve references, persist exact operations and expected versions. Show all changed fields and effects together. Never accept replacement arguments from the approve button.
2. Lock proposal and run. Check requester identity, membership, capability, pending state, revision and receipt. Rejection records no domain changes.
3. Lock targets in stable order, check versions and active assignees. A mismatch invalidates the whole batch. Show refreshed differences for new approval.
4. Apply the full batch, write audit receipt, update proposal and append events atomically. Roll back every effect on error. Return existing receipt on duplicate approval.
5. Report success from committed results. Any additional mutation requires fresh review even in the same run.

