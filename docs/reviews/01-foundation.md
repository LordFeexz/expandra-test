# Phase 01 Foundation

Status **PASS**. Both independent reviewers passed the Round 3 revision.

## Scope and baseline

The user approved the standalone prototype before implementation. The repository
had no commits. The app scaffold and local changes were captured before editing
at `/tmp/expandra-phase01.AwsCKu/before/app`, with Git status in
`/tmp/expandra-phase01.AwsCKu/git-status.txt`. The exact Round 1 patch is
`/tmp/expandra-phase01.AwsCKu/round-1.patch`. The Round 1 application archive SHA-256 is
`6309f3a0028f6622e36552e533367c147188784bf54aeb9d23001622ec1f053e`.
Local secrets, dependencies and generated build output were excluded.

- Build and tooling changes cover `app/package.json`, `app/bun.lock`,
  `app/vite.config.ts`, `app/tsconfig.json`, ignore files, the env template and
  the app README. Vitest and Playwright cover the server and the entry screen.
- `app/src/env.ts`, `app/src/hooks.server.ts` and `app/src/lib/server/`
  configure asynchronous environment validation, Drizzle and Better Auth.
  `app/src/routes/api/health/+server.ts` checks database connectivity.
- The entry screen and Tailwind tokens use the approved chat colors, three-bar
  mark and bundled Geist fonts. The SvelteKit demo routes and icon were removed.
  No animation is needed on this static screen. GSAP, Bits UI and Lucide are installed
  for subsequent interaction work.

## Migration

`app/drizzle/0000_foundation.sql` creates the Better Auth user, session,
account and verification tables. Reviewed primary keys, unique email and token
constraints, user foreign keys with cascades and lookup indexes. The migration
makes no changes to existing tables. The scaffold's unused example task table
was removed from the schema before generating the baseline. The developer
database was left untouched.

## Acceptance evidence

Checks ran from `app/` with Bun 1.4.5 and Node 25.2.1.

| Criterion | Command or evidence | Outcome |
| --- | --- | --- |
| Type checks | `bun run check` | 0 errors and 0 warnings |
| Lint | `bun run lint` | Prettier and ESLint passed |
| Environment regressions | `bun run test:unit` | 3 tests passed |
| Generate and apply baseline | `bun run db:generate --name foundation`, then `bun run db:migrate` twice with the disposable database URL | Four expected public tables, repeated migration succeeded |
| Production Node output | `bun run build` | adapter-node built successfully |
| Missing database configuration | `env -u DATABASE_URL -u OPENAI_API_KEY … node build` with valid test auth settings | Process exited 1 and reported `Missing or invalid server configuration: DATABASE_URL` |
| Database readiness without AI | `bun run test:e2e` with `TEST_DATABASE_URL` set to the migrated disposable database | HTTP 200, no-store, exactly the expected JSON |
| Unavailable PostgreSQL database | Separate `node build` process pointed at a nonexistent database, then `GET /api/health` | HTTP 503 with generic message, no connection details |
| Svelte source | `bun x @sveltejs/mcp svelte-autofixer` on both changed Svelte files | No issues or suggestions |
| Entry rendering | Same Playwright run | 5 total tests passed, including 4 entry renders with no console errors or horizontal overflow |

Screenshots from the built app with reduced motion:

- [390 × 844, light](evidence/01-foundation/foundation-entry-screen-at-390px-in-light-mode.png)
- [390 × 844, dark](evidence/01-foundation/foundation-entry-screen-at-390px-in-dark-mode.png)
- [1440 × 900, light](evidence/01-foundation/foundation-entry-screen-at-1440px-in-light-mode.png)
- [1440 × 900, dark](evidence/01-foundation/foundation-entry-screen-at-1440px-in-dark-mode.png)

The entry shows only the product identity and purpose. Its approved violet mark
anchors the title. A rule separates it from the surrounding whitespace. Both
themes honor the system preference. There are no controls, remote data, waiting
states or transitions on this screen.

## Independent review rounds

### Round 1

- Code, `phase01_code_r1`, **HOLD**. The reviewer verified the snapshot digest,
  inspected the migration and its four tables and journal in the disposable
  database, and exercised the built Node auth route. Incomplete PostgreSQL URLs
  selected the operating-system user's database. A trailing slash in the auth
  origin changed the session endpoint from HTTP 200 to 404. The missing-variable
  production startup check also needed an automated regression test.
- UI, `phase01_ui_r1`, **PASS**. The reviewer used the four screenshots and
  independently ran the Node build with Chromium at 320, 390 and 1440px in both
  system themes. The title, Geist font, document language, main landmark and one
  heading rendered with no overflow, console errors or motion. The description
  contrast was 5.75:1 light and 7.36:1 dark. There were no interactive controls,
  tabs, or data states at this phase. Reference patterns were Slack's entry
  priority, Linear's workspace destination and device theme selection in Google
  Search. No blocking or optional findings.

### Round 2

Current application archive SHA-256 `b0c849b55350eb63c019ddffae53fe53bee7b09764fe8e45d9da07f2a83b1a2b`.
The full phase patch is `/tmp/expandra-phase01.AwsCKu/round-2.patch`, with
the review fixes in `/tmp/expandra-phase01.AwsCKu/round-1-to-2.patch`.

- Runtime and migrations require an explicit PostgreSQL host and database path.
  `DATABASE_URL=postgres:// bun run db:migrate` now exits 1 before connecting.
- Better Auth receives a normalized HTTP(S) origin. The production browser
  harness starts with a trailing slash in `BETTER_AUTH_URL` and asserts that
  `GET /api/auth/get-session` returns 200 with no session.
- Playwright launches a separate copy of the production build without
  `DATABASE_URL` and checks its exit status and diagnostic.
- Type checks, lint and adapter-node build passed again. Vitest passed 11 tests
  and Playwright passed 7. The four linked screenshots were refreshed.
- Code, `phase01_code_r2`, **HOLD**. The reviewer verified the exact archive,
  rejection of five incomplete or conflicting PostgreSQL targets, origin
  normalization, Node startup failure with exit 1, and HTTP 200 for health and
  the session endpoint with the bare origin. All earlier findings were closed.
  A subsequent independent shutdown check superseded the preliminary PASS.
  SIGTERM closed the HTTP port, but a PostgreSQL socket stayed open and the
  process remained alive for more than 60 seconds.
- UI, `phase01_ui_r2`, **PASS**. The reviewer inspected all four fresh
  screenshots and independently tested the built app with a trailing-slash
  origin at 320, 390 and 1440px in both themes. Contrast, typography, semantic
  structure, zero motion, console and layout checks matched Round 1. No blockers
  or optional findings.

### Round 3

Current application archive SHA-256 `0db7ddf097c77eee5f4e6e66721fba3443eb2b288c74f16cfa467617c010759a`.
The full phase patch is `/tmp/expandra-phase01.AwsCKu/round-3.patch`, with
the shutdown fix in `/tmp/expandra-phase01.AwsCKu/round-2-to-3.patch`.

The pool closes after adapter-node drains the HTTP server. The regression test
starts a separate production Node process on an ephemeral port, calls health to
open a database connection, sends SIGTERM and asserts exit code 0 within 10
seconds. Type checks, lint, build and all 11 Vitest and 8 Playwright tests passed.
No UI source changed in this round.

- Code, `phase01_code_r3`, **PASS**. The reviewer independently verified that
  Node served the health and session endpoints, then exited with code 0 in
  14 ms after SIGTERM. Missing database configuration still exited with code 1.
  The reviewer also reran Vitest and read the four tables and migration journal.
  No blocking findings.
- UI, `phase01_ui_r3`, **PASS**. The reviewer verified the exact archive and
  independently checked Chromium at 320, 390 and 1440px in both themes with
  reduced motion. Typography, contrast, landmarks and console checks passed.
  No blocking or optional findings.

## Antislop verification for the entry screen

- R-02, R-17, R-18, R-28, R-36, R-38. Only the product name and descriptive
  sentence appear. No statistics, testimonials, FAQ or claims.
- R-03, R-25, R-32, R-34, R-39. Both themes were rendered at 390 and 1440px in
  Playwright without overflow. The first UI reviewer additionally verified 320px,
  contrast, language, title, main landmark, heading and reduced motion. The
  screen has no focus targets, form fields or embedded media.
- R-23, R-24, R-26, R-27, R-33, R-35, R-37, R-40. The approved prototype provided
  the mark and font. The implementation lives in Svelte and CSS. Playwright ran
  the built app and captured each theme and viewport with a clean browser
  console. There are no links or controls to click, data to load, hero images,
  or third-party scripts in the head. Web Vitals were not measured.
- R-01, R-04, R-06–R-10, R-12–R-14, R-19, R-22. The violet three-bar mark
  identifies Expandra. Geist preserves the approved typography and the thin
  rule groups the name and descriptor. No ornamental icons, cards, elevated
  surfaces, background textures, callouts or animations.
- C-1–C-5, R-05, R-11, R-15, R-16, R-20, R-21, R-29–R-31. The single heading is
  the focal point, the descriptor explains the product, and the whitespace
  isolates the single entry block. The two system themes use the approved
  neutral palette and violet accent. No call to action exists in this phase.
- Design read before implementation. A calm private workspace with ENERGY 1 /
  RHYTHM 2 / MOTION 1. This phase shows the entry only, with one compact focal
  point and no transition.
