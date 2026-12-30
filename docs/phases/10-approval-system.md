# 10 · Approval system

Depends on 09. Paths are proposed locations inside app/ relative to the package root or src/.

**Objective** — Handle stale proposals, rejection, duplicate receipts and success events.

## Implementation
- [ ] Persist review revisions and render exact impact
- [ ] Implement requester-only decisions and atomic application
- [ ] Handle stale proposals, rejection, duplicate receipts and success events
- [ ] Add proposals and decision route. Reuse versioned commands in a single transaction.
- [ ] Add coverage for the cases below.

## Files and responsibilities
lib/server/ai/approvals.ts, components/ProposalCard.svelte. Keep UI state in components and authoritative writes in server services. See the [architecture](../04-system-architecture.md) and [HTTP contracts](../06-api-specification.md).

## Acceptance and verification
Race two conflicting approvals. Fail the second item of a batch. Verify no partial commits and one receipt per successful decision. Capture the observed outcome for each case in the phase report.

## Definition of done
All listed checks pass, including relevant [regression cases](../11-testing-strategy.md). Record migration impact, commands and any remaining gaps before closing this phase.

