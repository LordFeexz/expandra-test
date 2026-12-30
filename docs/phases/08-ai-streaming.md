# 08 · AI streaming

Depends on 07. Paths are proposed locations inside app/ relative to the package root or src/.

**Objective** — Stream deltas, cancellation and errors independently of browser lifetime.

## Implementation
- [ ] Persist runs and implement leased parallel execution
- [ ] Budget context, invalidate summaries and call streaming SDK
- [ ] Stream deltas, cancellation and errors independently of browser lifetime
- [ ] Add runs, summaries, stop endpoint and message events.
- [ ] Add coverage for the cases below.

## Files and responsibilities
lib/server/ai/worker.ts, provider.ts, context.ts, components/RunMessage.svelte. Keep UI state in components and authoritative writes in server services. See the [architecture](../04-system-architecture.md) and [HTTP contracts](../06-api-specification.md).

## Acceptance and verification
Interleave two fake streams. Close one tab and stop one run. Verify retained partial text and independent completion. Capture the observed outcome for each case in the phase report.

## Definition of done
All listed checks pass, including relevant [regression cases](../11-testing-strategy.md). Record migration impact, commands and any remaining gaps before closing this phase.

