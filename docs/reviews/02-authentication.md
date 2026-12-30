# Phase 02 Authentication

Status **PASS**. Both independent reviewers passed the Round 2 revision.

## Scope

- Signup, sign-in and sign-out use the Better Auth HTTP handler and existing
  PostgreSQL user, account and session tables. Server actions apply the same
  rate limits as the auth API. The server assigns the rate-limit address.
- The authenticated layout shows the signed-in account. Onboarding becomes the
  default destination after auth. A validated internal `/join/{token}` path
  survives switching between sign-in and signup and continues after either.
  This phase establishes the continuation route. Phase 03 handles invitation
  lookup, disclosure, redemption and group creation.
- The UI carries over the approved Geist type, violet action, neutral panels
  and slanted mark. A single form makes the entry action prominent. At phone
  widths, 44px inputs and actions remain usable without relying on mouse hover.
  The error stays in the form. Pending submission disables re-submission and
  changes the button text. There is no nonessential motion.
- Existing phase baseline recorded in `/tmp/expandra-phase02.h2GIqo/before/app`
  and Git status in `/tmp/expandra-phase02.h2GIqo/git-status.txt`. The baseline
  is the passed Phase 01 Round 3 app.

## Migration impact

No schema changes. Reviewed the existing Better Auth migration and applied it
to a fresh disposable PostgreSQL database. No tests used the developer database.

## Independent reviewer rounds

### Round 1

Current snapshot SHA-256 `ce1b7049558073923e2e6d7cc494b89aa3e9ec1729a298cc2977b0b73729c144`.
The phase patch is `/tmp/expandra-phase02.h2GIqo/round-1.patch`.

- `bun run check`, `bun run lint` and `bun run build` passed. Svelte
  autofixer reported no issues or suggestions in the changed components.
- `bun run test:unit` passed 21 tests. Continuations are restricted to a
  token-shaped internal path. External schemes, protocol-relative URLs,
  traversal, malformed tokens, fragments and query parameters are rejected.
- `bun run test:e2e` passed 11 tests with `TEST_DATABASE_URL` targeting the
  Phase 02 disposable database. Two users registered in isolated contexts.
  Signing out one left the other signed in. Visiting and refreshing a protected
  route after sign-out returned to sign-in. The valid invitation path survived
  both signup and sign-in. Invalid login showed a form error. The endpoint
  rate-limited repeated attempts from the same connection despite differing
  client-supplied addresses. The Phase 01 health, fail-fast and shutdown
  regressions passed.
- The app rendered at 390 × 844 and 1440 × 900 in both system themes with
  reduced motion, no overflow and no console errors on sign-in. Tab put visible
  focus on the email field. Signup, sign-in, sign-out, account-mode switches
  and the return from the invite continuation were exercised in Chromium.
- A second built Node instance rejected a cross-origin form request with HTTP
  403. In Chromium with JavaScript disabled, signup, sign-out and sign-in
  worked through native form submissions.
- Code, `phase02_code_r1`, **HOLD**. A JSON registration with an empty name
  returned HTTP 200 and inserted a user with an empty display name. The
  reviewer required shared validation at Better Auth's write boundary and an
  API regression. A cross-origin POST sign-out was correctly rejected with
  the active session intact, but needed a regression test. The reviewer also
  independently verified native authentication, cookie revocation, rate limits,
  invite continuation and the persisted user, account and session records.
- UI, `phase02_ui_r1`, **HOLD**. Aborting an in-flight sign-in request at
  390 × 844 in dark mode replaced the form with a bare 500 page. The reviewer
  required recovery on the same screen with editable values and a working retry,
  including for sign-out. The reviewer otherwise verified both themes at 320,
  390 and 1440px, 44px targets, keyboard focus, reduced motion, pending and
  credential-error states and the full keyboard invitation flow.

### Round 2

Current snapshot SHA-256 `e8b16c927c26a9fcbb50f58839f953236f1357073df59bc42a6e933d288acff8`.
The cumulative patch is `/tmp/expandra-phase02.h2GIqo/round-2.patch`; the fixes
are in `/tmp/expandra-phase02.h2GIqo/round-1-to-2.patch`.

- Rate-limited public registration and account updates now share the display-name
  rule with the signup form. Playwright verifies that a whitespace-only name
  yields HTTP 400 without a cookie or a new user row.
- A credentialed cross-origin sign-out returns HTTP 403 and an authenticated
  refresh still succeeds. Enhanced forms show retry status on the same screen.
  Playwright aborted sign-in and sign-out, then retried both successfully.
  Email and password remained present on the sign-in retry.
- Type checks, lint and the production build passed again. Vitest passed 21 tests and Playwright
  passed 12, including the foundation regressions.
- Code, `phase02_code_r2`, **PASS**. Independently reran all 12 Playwright
  tests and verified persisted names are trimmed on signup and profile update,
  blank signup creates no user, cross-origin sign-out preserves the session,
  and same-origin sign-out revokes it. All prior findings were closed.
- UI, `phase02_ui_r2`, **PASS**. Independently rendered both forms at 320, 390
  and 1440px in both themes. Verified 44px targets, focus, no overflow or motion,
  and successful retry of aborted signup, sign-out and sign-in. The forms
  retained entered values. Invite continuation and protected redirects passed.

## Browser evidence

- [Mobile sign-in, dark](evidence/02-authentication/foundation-sign-in-screen-at-390px-in-dark-mode.png)
- [Mobile sign-in, light](evidence/02-authentication/foundation-sign-in-screen-at-390px-in-light-mode.png)
- [Desktop sign-in, dark](evidence/02-authentication/foundation-sign-in-screen-at-1440px-in-dark-mode.png)
- [Desktop sign-in, light](evidence/02-authentication/foundation-sign-in-screen-at-1440px-in-light-mode.png)
- [Mobile signup, dark](evidence/02-authentication/signup-mobile-dark.png)
- [Desktop signup, light](evidence/02-authentication/signup-desktop-light.png)
- [Desktop onboarding, light](evidence/02-authentication/welcome-desktop-light.png)
- [Mobile invite continuation, dark](evidence/02-authentication/invite-mobile-dark.png)
- [Sign-in pending](evidence/02-authentication/login-pending.png)
- [Sign-in error](evidence/02-authentication/login-error.png)
- [Sign-in transport retry](evidence/02-authentication/sign-in-retry.png)
- [Sign-out transport retry](evidence/02-authentication/sign-out-retry.png)
