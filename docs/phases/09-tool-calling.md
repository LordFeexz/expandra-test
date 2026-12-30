# 09 · Tool calling

Depends on 08. Paths are proposed locations inside app/ relative to the package root or src/.

**Objective** — Build immutable proposed operations for writes with no execution path yet.

## Implementation
- [ ] Define all fourteen strict asynchronous contracts
- [ ] Assemble partial calls and execute scoped reads
- [ ] Build immutable proposed operations for writes with no execution path yet
- [ ] Store tool call IDs and results. Use existing domain reads.
- [ ] Add coverage for the cases below.

## Files and responsibilities
lib/server/ai/tools, lib/contracts/tools.ts. Keep UI state in components and authoritative writes in server services. See the [architecture](../04-system-architecture.md) and [HTTP contracts](../06-api-specification.md).

## Acceptance and verification
Split JSON across chunks. Test disabled capabilities, invalid IDs and a mixed batch. Confirm zero writes to shared work. Capture the observed outcome for each case in the phase report.

## Definition of done
All listed checks pass, including relevant [regression cases](../11-testing-strategy.md). Record migration impact, commands and any remaining gaps before closing this phase.

