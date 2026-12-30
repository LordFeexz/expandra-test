# Phase 03 Groups

Status **HOLD** pending independent Round 3 re-review (deferred for a user-requested immediate local commit). The Phase 04 gate remains closed.

## Scope

Create, list, rename, invite, join and leave use actor-scoped services and
same-origin API routes. The drawer switches between authorized groups, filters
the existing group list and shows the active room roster. The invitation sheet
creates, copies, rotates or revokes a seven-day link. Preview discloses the group
name and what joining exposes. On entry the app selects the last room eligible
for the signed-in account or an accessible fallback. Onboarding handles an
account with no groups.

Group creation and invite operations use actor-scoped request receipts. Group
settings edits use the displayed version. Membership changes and their event
records commit together. Invite links contain derived tokens. PostgreSQL stores
digests and receipt identifiers. The room retains its historical membership
rows when users leave, and revokes outstanding links after the last member leaves.

The approved layout uses the 248px desktop navigation and a narrower modal
drawer. The room remains the first-read object, with violet indicating the
selected room and primary share action. Lucide glyphs identify the drawer,
group, link and settings actions. Bits UI handles dialog semantics and focus.
GSAP uses a 200ms small directional entrance to orient the user to the drawer
or sheet and skips the animation under reduced motion.

## Migration impact

Baseline at `/tmp/expandra-phase03.r4yvZw/before/app` with starting Git status
at `/tmp/expandra-phase03.r4yvZw/git-status.txt`.
`drizzle/0001_groups.sql` adds groups, memberships, invitations, agent
templates, room events and receipts. The migration introduces an active
membership lookup index and a partial unique index for the current invite.
Template copying will run inside the group creation transaction when the agent
schema is added in Phase 07. Live event delivery starts in Phase 04.

The SQL was reviewed and applied alongside the Phase 01 migration to a fresh
disposable PostgreSQL database. Expiration fixtures target only the specific
test invitation in that database. No developer database was used.

## Review rounds

### Round 1

Exact application archive SHA-256
`aecb15e1ee55c3c26b89619b6e52ae656314820ab0965bd4486c6864089b8737`.
Full phase patch at `/tmp/expandra-phase03.r4yvZw/round-1.patch`.

- `bun run check`, `bun run lint`, `bun run test:unit` (21 tests) and
  `bun run build` passed. Svelte autofixer reported no remaining issues or
  suggestions in the changed components.
- `bun run db:generate --name groups` produced the migration and then confirmed
  no schema drift. `bun run db:migrate` applied the baseline and groups
  migration to the new Phase 03 disposable database.
- `bun run test:e2e` passed all 13 tests with the disposable database,
  including the previous phase regressions. Three isolated contexts confirmed
  Alex and Leo share the room roster and Nina has no membership, room access
  or invite-creation authority. Repeating the same join in parallel left one
  membership and a stable cursor. Concurrent group creates shared one
  receipt; changing the input under the same key gave 409. Repeated link
  generation returned precisely the original result.
- A stale rename returned 409 with current authorized name and version.
  Replaced, explicitly revoked and expired links rejected access. After the
  last member left, the room persisted, membership access stopped and the
  last invite returned 410. The room switcher and home redirect reopened
  the last accessible room. UI tests covered keyboard opening and closing
  the drawer, focus return, search and no-results state, the link clipboard,
  invite disclosure, group settings and the leave confirmation.
- Code, `phase03_code_r1`, **HOLD**. Independently ran all 13 production browser
  tests and verified the migration and redacted receipts. Changing only the
  case of a UUID let a repeat request rotate again under the same idempotency
  key. The JSON rename endpoint also coerced `true` into version 1. Both
  caused unintended writes.
- UI, `phase03_ui_r1`, **HOLD**. The reviewer reproduced stale
  confirmation after copying a link and then rotating it. The old link
  became invalid but the sheet still indicated the visible link was copied.
  At 320px, a legal 77-character room name overflowed the invitation sheet
  and moved its Close control out of reach. Normal room names rendered at
  320, 390, 900 and 1440px in both themes. The reviewer verified keyboard
  focus containment and return, including the nested leave dialog, and
  confirmed that changing the motion preference cleared the entrance transform.

### Round 2

Read-only `app/` source fingerprint SHA-256
`506ab7ba8b54885e8d7025e36922243a4fa8e2f2986b0ec0fa9365089381d78e`.

- Applied Round 1 fixes (`groupId = z.uuid().toLowerCase()`, strict
  `groupRename` + `groupRenameForm`, link-scoped `copied` state with reset on
  rotate/revoke/close, and `[overflow-wrap:anywhere]` + `grid-cols-[minmax(0,1fr)]`
  + `shrink-0` Close button).
- `bun run check` (0 errors, 0 warnings), `bun run lint`, `bun run test:unit`
  (21 tests), `bun run build`, `db:migrate`, `svelte-autofixer` (6 Svelte files,
  no issues or suggestions), and `TEST_DATABASE_URL=postgresql://127.0.0.1/expandra_phase03_r4yvzw bun run test:e2e`
  (13/13 tests in 14.6s) passed.
- Code, `phase03_code_r2`, **HOLD**. Confirmed Round 1 fixes in source except
  `groupVersion` and `groupRenameForm` accepted integers above PostgreSQL `int4`
  max (`2147483647`), and flagged missing contract unit tests plus incomplete
  API boundary and 80-character wrapping coverage. Note: subagent shell commands
  and reading `~/.agents/` timed out on permission prompts in the non-interactive
  reviewer session, so its review was static plus provided evidence.
- UI, `phase03_ui_r2`, **HOLD**. Confirmed Round 1 fixes visually in
  `invite-long-name-mobile-light.png` and in source, then flagged an async
  `copyInvite()` close-then-reopen clipboard resolution race and missing vertical
  padding (`py-2`) on wrapped `.primary-button, .secondary-button` links on
  `/welcome?new=1`. Subagent shell/temp-file permissions timed out, so live
  Chromium inspection ran in the main session for Round 3.

### Round 3 (automated checks passed; independent re-review deferred)

Read-only `app/` source fingerprint SHA-256
`a3b0f3e1e9a81d12cecbc1e562e416786c0eb8e5bebbd51325f5c42d91cbd002`.

- **Fixes applied:**
  - `app/src/lib/contracts/groups.ts`: capped `groupVersion` to PostgreSQL `int4`
    (`min(1).max(2_147_483_647)`), bounded `groupRenameForm` regex to
    `/^[1-9][0-9]{0,9}$/`, and exported `invitationId = z.uuid().toLowerCase()`
    (wired into `invitations/[invitationId]/+server.ts` and
    `g/[groupId]/+page.server.ts`).
  - `app/src/routes/(workspace)/g/[groupId]/+page.svelte`: added `copySeq` guard
    in `copyInvite()` (incremented on start, close, and navigation), `min-w-0` on
    the invite link label, `empty:-mt-4` on the invite status element, and
    `text-sm` on `"Group name saved."`.
  - `app/src/routes/layout.css`: added `py-2` to `.primary-button, .secondary-button`
    so wrapped multi-line buttons keep vertical breathing room.
  - `app/src/routes/(workspace)/+layout.svelte`: switched `break-words` to
    `[overflow-wrap:anywhere]`.
  - Added `app/src/lib/contracts/groups.test.ts` (5 unit tests covering UUID
    normalization, group names, strict JSON/form `int4` versions, and invite
    token validation).
  - Expanded `app/tests/groups.spec.ts` to cover `401` unauthenticated, `403`
    invalid/missing `Origin`, outsider `404` on `PATCH`/`leave`/invite `DELETE`,
    cross-group invite revocation isolation, JSON `version: 2147483648` -> `422`,
    uppercase `groupId` replay HTTP `201`, redacted DB check for `invitations` and
    `group_receipts`, re-join after leave, copy -> revoke `"Link revoked."`,
    deferred async `clipboard.writeText` close -> reopen race, nested
    Settings -> Leave Escape focus return, GSAP `no-preference` identity
    completion (`matrix(1, 0, 0, 1, 0, 0)`) and `reduce` revert (`none`), 44px
    header touch targets, and exact 80-character unbroken room names across
    320x568, 390x844, 900x900, and 1440x900 in both light and dark modes (plus
    `/welcome?new=1` 8px vertical padding and `/join/[token]` preview).
  - Did not modify `app/src/lib/components/GroupDialog.svelte` (edit permission
    was denied; GSAP identity test matches its existing behavior).
- **Verified commands and outcomes:**
  - `bun x @sveltejs/mcp svelte-autofixer` on all 7 Phase 03 `.svelte` files
    (`GroupDialog`, `GroupDrawer`, `GroupForm`, `(workspace)/+layout`,
    `g/[groupId]/+page`, `welcome/+page`, `join/[token]/+page`) -> zero issues,
    zero suggestions.
  - `bun run format && bun run check && bun run lint && bun run test:unit && bun run build && TEST_DATABASE_URL=postgresql://127.0.0.1/expandra_phase03_r4yvzw bun run test:e2e`
    -> exit 0 (`svelte-check` 0 errors/0 warnings, Prettier & ESLint clean,
    Vitest 3 files / 26 tests passed, adapter-node build succeeded, Playwright
    13/13 passed in 27.7s).
  - Read-only `psql postgresql://127.0.0.1/expandra_phase03_r4yvzw` -> 10 public
    tables, 19 indexes, `bad_digests = 0 / 46`, `bad_receipts = 0 / 96`.
- **Independent review status:** Deferred before this checkpoint commit at the
  user's explicit request ("do not use sub agent i need to commit it right now").
  Run Round 3 independent code and UI reviews and close any findings before
  starting Phase 04.

## Browser evidence

- [Onboarding, mobile dark](evidence/03-groups/onboarding-mobile-dark.png)
- [Room, 320px dark](evidence/03-groups/room-320-dark.png)
- [Room, mobile dark](evidence/03-groups/room-mobile-dark.png)
- [Room, mobile light](evidence/03-groups/room-mobile-light.png)
- [Room, 900px light](evidence/03-groups/room-900-light.png)
- [Room, desktop dark](evidence/03-groups/room-desktop-dark.png)
- [Room, desktop light](evidence/03-groups/room-desktop-light.png)
- [Drawer and roster, mobile dark](evidence/03-groups/drawer-mobile-dark.png)
- [Drawer, 80-char name at 320px dark](evidence/03-groups/drawer-long-name-320-dark.png)
- [Invitation sheet, link redacted](evidence/03-groups/invite-mobile-dark.png)
- [Invitation sheet, 80-char active link at 320px light, redacted](evidence/03-groups/invite-long-name-mobile-light.png)
- [Settings nested leave dialog, mobile dark](evidence/03-groups/settings-leave-mobile-dark.png)
- [Welcome workspace, 80-char room chip at 320px dark](evidence/03-groups/welcome-long-name-320-dark.png)
- [Invitation preview](evidence/03-groups/preview-desktop-light.png)
- [Expired invitation](evidence/03-groups/invite-unavailable.png)

The first published `@lucide/svelte` package tried in Phase 01 pointed to
missing build files. Phase 03 uses the working Lucide Svelte 0.577 release.
