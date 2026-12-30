# Expandra project conventions

Read README.md, the relevant docs/phases checklist and app/AGENTS.md before application work. Keep design/ standalone. Production implementation requires design approval.

- Use SvelteKit, Svelte 5, TypeScript, Tailwind 4, Bits UI, Lucide, GSAP and Bun tooling. Target adapter-node and a long-running Node process.
- Use local PostgreSQL with Drizzle and Better Auth email/password. Review migrations. Never run destructive tests against the developer database.
- Always await Zod parseAsync or safeParseAsync first at validation boundaries. Do not use synchronous parse or safeParse.
- Scope every query, event and tool to authorized membership. No group roles. Use version checks, atomic mutations and durable event receipts.
- Use the official OpenAI JS SDK server-side only. Require requester approval before any AI mutation of shared work. Keep concurrent runs independent.
- Ship mobile-first layouts with keyboard support and reduced-motion alternatives. Test changes with Vitest and Playwright. Record actual checks and limitations.

