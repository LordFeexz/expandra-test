# Execution plan

Stage 1 covers design and planning. Start these phases only after prototype approval. Work inside the existing app package. Each phase links to its checklist and acceptance test.

| Phase | Depends on | Visible outcome |
|---|---|---|
| [01 Foundation](phases/01-foundation.md) | Design sign-off | Validate server environment asynchronously and connect Drizzle to local PostgreSQL |
| [02 Authentication](phases/02-authentication.md) | 01 | Preserve internal invite destination and add onboarding |
| [03 Groups](phases/03-groups.md) | 02 | Build drawer, roster, link sheet and initial room selection |
| [04 Realtime chat](phases/04-realtime-chat.md) | 03 | Add composer, member mentions, quotes, edits and tombstones |
| [05 Task management](phases/05-task-management.md) | 04 | Broadcast changes and reconcile optimistic completion |
| [06 Artifacts](phases/06-artifacts.md) | 05 | Keep unsaved draft through conflict resolution |
| [07 AI agents](phases/07-ai-agents.md) | 06 | Build capability editor, unique handles and mention resolution |
| [08 AI streaming](phases/08-ai-streaming.md) | 07 | Stream deltas, cancellation and errors independently of browser lifetime |
| [09 Tool calling](phases/09-tool-calling.md) | 08 | Build immutable proposed operations for writes with no execution path yet |
| [10 Approval system](phases/10-approval-system.md) | 09 | Handle stale proposals, rejection, duplicate receipts and success events |
| [11 Polish and testing](phases/11-polish-and-testing.md) | 10 | Document deploy, listener recovery, backup restore and provider smoke results |

## Review gates
- After 04 demonstrate private, live chat to two authenticated users.
- After 06 demonstrate human collaboration with version conflicts.
- After 08 demonstrate parallel streaming without mutations.
- After 10 demonstrate the [acceptance story](01-product-requirements.md) end to end.
- After 11 release only with successful provider compatibility, isolation and recovery checks.

Keep production AI writes disabled until approval enforcement passes. If a release regresses, disable affected features, drain workers and revert application code to the last schema-compatible build. Preserve committed work and use reviewed forward migrations for data repairs.

