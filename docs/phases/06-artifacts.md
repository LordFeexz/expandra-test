# 06 · Artifacts

Depends on 05. Paths are proposed locations inside app/ relative to the package root or src/.

**Objective** — Keep unsaved draft through conflict resolution.

## Implementation
- [ ] Add immutable revisions and task links
- [ ] Build responsive editor, sanitized preview, history and restore
- [ ] Keep unsaved draft through conflict resolution
- [ ] Implement artifact heads, versions and composite FK from tasks. Emit changed head on save.
- [ ] Add coverage for the cases below.

## Files and responsibilities
lib/server/artifacts, components/ArtifactEditor.svelte. Keep UI state in components and authoritative writes in server services. See the [architecture](../04-system-architecture.md) and [HTTP contracts](../06-api-specification.md).

## Acceptance and verification
Save divergent edits in two windows. Verify conflict, merge and restoration preserve every version. Capture the observed outcome for each case in the phase report.

## Definition of done
All listed checks pass, including relevant [regression cases](../11-testing-strategy.md). Record migration impact, commands and any remaining gaps before closing this phase.

