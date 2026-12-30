# 03 · Groups

Depends on 02. Paths are proposed locations inside app/ relative to the package root or src/.

**Objective** — Build drawer, roster, link sheet and initial room selection.

## Implementation
- [ ] Add group, membership, invitation and agent template migrations
- [ ] Create, list, rename, invite, join and leave through scoped services
- [ ] Build drawer, roster, link sheet and initial room selection
- [ ] Implement group and invitation contracts. Prepare agent-copy hook for phase 07.
- [ ] Add coverage for the cases below.

## Files and responsibilities
lib/server/groups, routes/g/[groupId], components/GroupDrawer.svelte. Keep UI state in components and authoritative writes in server services. See the [architecture](../04-system-architecture.md) and [HTTP contracts](../06-api-specification.md).

## Acceptance and verification
Try repeated joins, revoked and expired links, and leaving the last group. Confirm outsider access is denied. Capture the observed outcome for each case in the phase report.

## Definition of done
All listed checks pass, including relevant [regression cases](../11-testing-strategy.md). Record migration impact, commands and any remaining gaps before closing this phase.

