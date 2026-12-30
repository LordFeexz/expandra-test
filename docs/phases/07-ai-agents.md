# 07 · AI agents

Depends on 06. Paths are proposed locations inside app/ relative to the package root or src/.

**Objective** — Build capability editor, unique handles and mention resolution.

## Implementation
- [ ] Wire idempotent template seeding and group creation copies
- [ ] Backfill missing defaults for existing groups once
- [ ] Build capability editor, unique handles and mention resolution
- [ ] Expose scoped agent routes and connect mention references.
- [ ] Add coverage for the cases below.

## Files and responsibilities
scripts/seed-agents.ts, lib/server/agents, components/AgentForm.svelte. Keep UI state in components and authoritative writes in server services. See the [architecture](../04-system-architecture.md) and [HTTP contracts](../06-api-specification.md).

## Acceptance and verification
Run seed twice. Customize one copy and confirm another group and subsequent seed leave it unchanged. Capture the observed outcome for each case in the phase report.

## Definition of done
All listed checks pass, including relevant [regression cases](../11-testing-strategy.md). Record migration impact, commands and any remaining gaps before closing this phase.

