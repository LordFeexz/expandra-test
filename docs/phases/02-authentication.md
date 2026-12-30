# 02 · Authentication

Depends on 01. Paths are proposed locations inside app/ relative to the package root or src/.

**Objective** — Preserve internal invite destination and add onboarding.

## Implementation
- [ ] Review Better Auth schema and migrations
- [ ] Build signup, login, logout and authenticated layout
- [ ] Preserve internal invite destination and add onboarding
- [ ] Use session and account tables via Better Auth handlers.
- [ ] Add coverage for the cases below.

## Files and responsibilities
src/lib/server/auth.ts, hooks.server.ts, routes/(auth). Keep UI state in components and authoritative writes in server services. See the [architecture](../04-system-architecture.md) and [HTTP contracts](../06-api-specification.md).

## Acceptance and verification
Register two users and sign out one. Refresh a protected route and check redirect plus safe invite continuation. Capture the observed outcome for each case in the phase report.

## Definition of done
All listed checks pass, including relevant [regression cases](../11-testing-strategy.md). Record migration impact, commands and any remaining gaps before closing this phase.

