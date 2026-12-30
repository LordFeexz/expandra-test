# Expandra

A mobile-first private group chat where people and AI agents turn conversations into shared work.

## Review the design

Open [design/index.html](design/index.html) in a browser. No install or credentials needed. The prototype uses in-memory examples. Reload to reset.

1. Approve the two proposed tasks in Website launch. Open Tasks and check one off.
2. Send **@Writer draft a brief**. Approve it and open Artifacts to edit, preview and save a revision.
3. Send **@AI create tasks** and stop or reject the response. Try switching groups during streaming.
4. Open the sidebar for agent settings, theme and profile. Choose Sign out to preview login and registration with fictional data.

The demo simulates one participant, canned AI output, invites and authentication. It has no backend, persistent accounts, live synchronization or real conflict resolution. The Markdown preview supports a small subset. Production behavior is specified below. Browser assets are local copies of Geist, Lucide and GSAP with their distributed notices.

[Mobile preview](design/mobile.png) · [Desktop preview](design/desktop.png)

## Execution documents

1. [Product requirements](docs/01-product-requirements.md)
2. [User flows](docs/02-user-flows.md)
3. [Design system](docs/03-design-system.md)
4. [System architecture](docs/04-system-architecture.md)
5. [PostgreSQL and Drizzle schema](docs/05-database-schema.md)
6. [HTTP contract](docs/06-api-specification.md)
7. [Realtime delivery](docs/07-realtime-architecture.md)
8. [AI execution](docs/08-ai-orchestration.md)
9. [Function contracts](docs/09-ai-tools.md)
10. [Access and data boundaries](docs/10-security-and-permissions.md)
11. [Verification plan](docs/11-testing-strategy.md)
12. [Execution plan](docs/12-execution-plan.md)

Implementation awaits design sign-off. The app/ scaffold is separate from this reference.


## AI coder workflow

Use the [phase-by-phase implementation prompt](docs/prompts/implement-expandra.md) after design approval. Each phase requires an independent code review. Interface changes also require a rendered UI review. Keep review reports in `docs/reviews/`.
