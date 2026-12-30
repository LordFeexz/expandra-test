# Verification plan

Use Vitest for pure logic, integration tests against disposable PostgreSQL and Playwright with three isolated browser contexts. Use a deterministic fake provider with controlled chunk boundaries. Never run destructive fixtures on the user's local working database.

| Scenario | Expected observation |
|---|---|
| Alex creates, Leo joins, Nina stays outside | Same history for Alex and Leo. Nina gets no messages, events, files or tool results |
| Post and reply during reconnect | Exactly one message each, preserved order, correct quote |
| Two concurrent streams with interleaved text and fragmented JSON | Both clients agree on each output and each tool input |
| Close the requester's tab | Other member watches completion. Requester reloads persisted state |
| Wrong approver, reject, double-click, stop | Only one valid approval can write. Others commit nothing |
| Concurrent reassignment plus stale batch | No partial writes. New review required |
| Divergent artifact saves | Version history intact and local draft recoverable |
| Leave while streaming or awaiting approval | No subsequent delivery or authorized changes |
| Expired invite, renamed agent, missing provider | Clear recoverable state without duplicate data |
| Restart worker after commit | Receipt reused and no duplicate tasks |
| Mobile keyboard, reduced motion, dark/light, long code | Composer usable, no page overflow, visible focus and readable states |

Run check, lint, unit, integration, build and browser suites before handoff. Verify real streaming and function calls separately when credentials exist. Record environment, exact commands, results and skipped checks. Prototype smoke checks do not count as production tests.

