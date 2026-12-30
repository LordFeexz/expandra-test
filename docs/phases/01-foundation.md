# 01 · Foundation

Depends on Design sign-off. Paths are proposed locations inside app/ relative to the package root or src/.

**Objective** — Validate server environment asynchronously and connect Drizzle to local PostgreSQL.

## Implementation
- [ ] Audit the existing scaffold and nested instructions
- [ ] Align adapter-node, Bun tooling, Tailwind tokens, Bits UI, GSAP and test scripts
- [ ] Validate server environment asynchronously and connect Drizzle to local PostgreSQL
- [ ] Generate migration baseline and test health without requiring an AI key.
- [ ] Add coverage for the cases below.

## Files and responsibilities
app/package.json, svelte.config.js, src/lib/server/db, src/routes/+layout.svelte. Keep UI state in components and authoritative writes in server services. See the [architecture](../04-system-architecture.md) and [HTTP contracts](../06-api-specification.md).

## Acceptance and verification
Build and start the Node output. Simulate missing DATABASE_URL and confirm a clear startup failure. Capture the observed outcome for each case in the phase report.

## Definition of done
All listed checks pass, including relevant [regression cases](../11-testing-strategy.md). Record migration impact, commands and any remaining gaps before closing this phase.

