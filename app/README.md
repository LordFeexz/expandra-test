# Expandra app

Use Bun for installs and project commands. The production build runs on Node.

1. Install dependencies with `bun install --frozen-lockfile`.
2. Create a local PostgreSQL database for Expandra and copy `.env.example` to `.env`.
3. Set `DATABASE_URL`, `ORIGIN` and `BETTER_AUTH_URL` for your environment. Generate
   `BETTER_AUTH_SECRET` with `openssl rand -base64 32`.
4. Review the SQL in `drizzle/` and apply it with `bun run db:migrate`.
5. Start development with `bun run dev`.

Use `bun run build` and `node --env-file=.env build` to start the local production build.
Set both origins and `PORT` to the desired production test origin and port.
`GET /api/health` checks that PostgreSQL is reachable. It runs without AI credentials.

## Checks

Run `bun run check`, `bun run lint`, `bun run test:unit` and `bun run build`.
Install Chromium with `bun x playwright install chromium`. Apply the migrations to a
separate disposable PostgreSQL database, then set `TEST_DATABASE_URL` to its URL
and run `bun run test:e2e`. Playwright starts production instances on ports 4173
and 4174 so the three-user room fixture has an independent authentication rate limit.
