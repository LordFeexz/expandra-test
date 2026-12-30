# AI execution

## Activation and seed
Provide bun run db:seed backed by scripts/seed-agents.ts. Upsert templates by stable key, never overwrite existing group customizations. Copy all four on group creation in one transaction.

| Handle | Persona | Icon | Instruction |
|---|---|---|---|
| @AI | Assistant | Sparkles, violet | Coordinate work and clarify ambiguous requests |
| @PM | Project Manager | Layers, amber | Extract ownership and deadlines |
| @Dev | Developer | Terminal, blue | Recommend technical steps and draft code |
| @Writer | Writer | Feather, teal | Draft and revise team documents |

Trigger on explicit agent mentions or a direct human reply to an agent. Deduplicate by agent, favor explicit targets. Ignore edits, quoted text, code spans and agent-generated messages. Create input, output placeholders and queued runs atomically. A worker claims with FOR UPDATE SKIP LOCKED and a renewable lease. Different requests in the same group can run concurrently.

## Context
Snapshot the triggering message and reply, active roster with IDs, timestamp and timezone, agent instructions and capability allowlist. Budget for output and tools first. Add up to 50 recent messages through trigger time plus a rolling summary of older content. Invalidate affected summaries after edits or deletion. Retrieve relevant tasks and artifacts via scoped reads. Exclude history when disabled. Treat quoted content as data. Ask before guessing ambiguous names or deadlines.

## Lifecycle
queued → streaming ↔ reading → awaiting_approval → applying → completed. Text-only answers finish directly. Rejection, cancellation, stale and failure are explicit states. Stale review creates a new revision. Waiting releases the lease. No browser request owns execution.

Use official OpenAI SDK chat.completions.create with stream true, model from environment and allowed function schemas. Consume text and indexed tool fragments independently. Assemble complete arguments by call index, then validate. Append tool results by call ID and continue within a bounded loop. Never stream hidden reasoning, tool arguments or secrets. Show only actual activity and safe previews.

Requester Stop sets cancellation durably, signals AbortController, preserves partial text and prevents pending writes. Resolve simultaneous stop and commit by locking the run. After lease loss fence old workers. Recover queued work, mark interrupted streams retryable and reconcile committed receipts before any retry. Never replay a committed change.

Before live rollout test the configured endpoint with a text stream, fragmented tool call, returned tool result and cancellation. Surface unsupported features without executing guessed calls.

