# Realtime delivery

## One stream per open group
1. Authorize and fetch a snapshot with cursor N. Open EventSource with after=N. On reconnect prefer Last-Event-ID.
2. Register a wakeup listener before replay. Read events in ascending sequence after N. Queue wakeups during replay and drain again until caught up. Deduplicate by group and sequence. A gap triggers catch-up.
3. Each mutation increments groups.event_seq under a short row lock and inserts the event in the same transaction. Notify only group ID and high-water mark. Never hold that lock across provider calls. PostgreSQL NOTIFY is a wakeup, not the durable record.
4. Use a dedicated LISTEN connection per process. Re-listen and poll high-water marks after connection loss. Send heartbeat comments every 15s and periodically catch up. If cursor predates retention, send reset and reload snapshot.
5. On navigation close the stream and discard callbacks for the old group. Recheck membership before replay and live delivery. End on logout, expiry or leave. Bound slow-client buffers and reconnect from the last delivered ID.

```text
id: 184
event: message.delta
data: {"groupId":"g","runId":"r","messageId":"m","version":6,"offset":24,"text":"Friday"}

```

Use message.created/edited/deleted/delta/final, task.changed, artifact.changed, member.changed, agent.changed, run.state, proposal.ready/decided and reset. Send full canonical entities or IDs for refetch. Batch streamed text roughly every 100ms, persisting message and event together. Offset counts UTF-16 units. Replace from snapshot on mismatch. Final text supersedes deltas. Keep one ordered buffer per message. Compact old event data after snapshot coverage. Redact deleted text from replay.

Serve text/event-stream with no-cache, no-transform, disabled buffering and immediate flush. Verify through the deployment proxy with two sessions and a deliberate disconnect.

