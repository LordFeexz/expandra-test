# 05 · Task management

Depends on 04. Paths are proposed locations inside app/ relative to the package root or src/.

**Objective** — Broadcast changes and reconcile optimistic completion.

## Implementation
- [ ] Implement versioned task commands and source references
- [ ] Build grouped list, filters and editing sheet
- [ ] Broadcast changes and reconcile optimistic completion
- [ ] Add tasks and task endpoints. Defer artifact FK to phase 06.
- [ ] Add coverage for the cases below.

## Files and responsibilities
lib/server/tasks, components/TaskList.svelte, components/TaskSheet.svelte. Keep UI state in components and authoritative writes in server services. See the [architecture](../04-system-architecture.md) and [HTTP contracts](../06-api-specification.md).

## Acceptance and verification
Check and reopen a task across devices. Attempt stale edits and assignment to a departed member. Capture the observed outcome for each case in the phase report.

## Definition of done
All listed checks pass, including relevant [regression cases](../11-testing-strategy.md). Record migration impact, commands and any remaining gaps before closing this phase.

