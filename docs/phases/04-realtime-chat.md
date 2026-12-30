# 04 · Realtime chat

Depends on 03. Paths are proposed locations inside app/ relative to the package root or src/.

**Objective** — Add composer, member mentions, quotes, edits and tombstones.

## Implementation
- [ ] Implement ordered event log and dedicated listener
- [ ] Build snapshot, SSE replay and deduplication
- [ ] Add composer, member mentions, quotes, edits and tombstones
- [ ] Migrate messages, mentions, events and request receipts. Implement message and stream routes.
- [ ] Add coverage for the cases below.

## Files and responsibilities
lib/server/chat, lib/server/events, components/Conversation.svelte. Keep UI state in components and authoritative writes in server services. See the [architecture](../04-system-architecture.md) and [HTTP contracts](../06-api-specification.md).

## Acceptance and verification
Compare two windows through disconnect, resend and reconnection. Confirm a third room sees no activity. Capture the observed outcome for each case in the phase report.

## Definition of done
All listed checks pass, including relevant [regression cases](../11-testing-strategy.md). Record migration impact, commands and any remaining gaps before closing this phase.

