# 11 · Polish and testing

Depends on 10. Paths are proposed locations inside app/ relative to the package root or src/.

**Objective** — Document deploy, listener recovery, backup restore and provider smoke results.

## Implementation
- [ ] Complete responsive layouts, keyboard paths, feedback and GSAP reduced motion
- [ ] Exercise full regression matrix with disposable database
- [ ] Document deploy, listener recovery, backup restore and provider smoke results
- [ ] Check migrations on empty and upgraded data. Validate proxy SSE and endpoint errors.
- [ ] Add coverage for the cases below.

## Files and responsibilities
tests, deployment configuration, design tokens and shared components. Keep UI state in components and authoritative writes in server services. See the [architecture](../04-system-architecture.md) and [HTTP contracts](../06-api-specification.md).

## Acceptance and verification
Run the landing-page story with three sessions. Attach test output and phone, tablet and desktop screenshots. Record any blocked live-provider checks. Capture the observed outcome for each case in the phase report.

## Definition of done
All listed checks pass, including relevant [regression cases](../11-testing-strategy.md). Record migration impact, commands and any remaining gaps before closing this phase.

