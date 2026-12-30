# System architecture

## Deployment target
One long-running SvelteKit process with adapter-node on a VPS, local PostgreSQL for development and an OpenAI-compatible endpoint. Use Bun for package management. The existing app scaffold uses adapter-bun. Reconcile during foundation after approval. Keep the prototype independent.

Browser → SvelteKit HTTP handlers → domain services → Drizzle/PostgreSQL. A dedicated PostgreSQL connection listens for committed event IDs. The SSE hub fans out authorized changes. A server-owned worker claims persisted runs and calls the official OpenAI JS SDK. The browser holds no provider credentials or execution authority.

## Boundaries under app/src
- routes/(auth) and routes/g/[groupId] load session and initial snapshot. lib/components owns Bits UI surfaces, Tailwind 4 tokens, Lucide and GSAP.
- hooks.server.ts resolves Better Auth. lib/server/db owns schema and transactions. lib/server/groups, chat, tasks and artifacts share membership checks and versioned commands.
- lib/server/events owns event log, listener and SSE. lib/server/ai owns worker, context, tools and approvals. Keep provider code server-only.
- lib/contracts owns typed request and event schemas. Validate asynchronously at each trust boundary.

## Runtime
Use DATABASE_URL, BETTER_AUTH_SECRET, BETTER_AUTH_URL, OPENAI_API_KEY, OPENAI_BASE_URL and OPENAI_MODEL. Provisional model is deepseek-v4.1-flash-1017. Allow chat without configured AI. Return a setup error on agent invocation. Use a separate disposable test database.

On startup establish listener and worker once per process. Bound provider concurrency with capacity for at least two independent requests. During shutdown stop claiming, finish bounded work, close listeners and release leases. Disable proxy buffering for event streams. Record run latency, connection count, failures and retries by ID without message bodies.

