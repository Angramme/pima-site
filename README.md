# Æ PIMA

The unofficial site of the PIMA alumni (Sorbonne Université): [pima.ozieblowski.dev](https://pima.ozieblowski.dev).

Astro (server-rendered, on Vercel), Preact for the interactive parts, Tailwind, and Postgres on Supabase through Drizzle.

## Developing

```bash
pnpm install
pnpm dev
```

`pnpm dev` starts a throwaway in-memory Postgres (PGlite) with the real migrations and fake alumni, then `astro dev` against it. No account or `.env` is needed. Log in as `admin` / `admin-dev-password` or `etudiant` / `etudiant-dev-password`, or use the shortcuts on `/login`. `ancien-format` / `ancien-format-password` has a pre-2026 password hash. Press `g` to show the grid. `pnpm dev:slow` delays every page and action by 1.5 s (`MOCK_DELAY=<ms> pnpm dev` for another delay), to see the loading spinners. `psql -h 127.0.0.1 -p 54329 -U postgres` opens the database.

`pnpm check` type-checks everything, `pnpm build` builds for Vercel, `pnpm banners` re-renders the banner prints.

## Code

- `src/pages/`: one file per page; `src/actions/index.ts`: every form and button that changes data
- `src/components/`: `.astro` components render on the server; `.tsx` ones are Preact islands that run in the browser
- `src/lib/db/schema.ts`: the tables, the single source for the SQL migrations in `drizzle/`
- `src/middleware.ts`: sessions, the `/restricted` guard, security headers (listed in `vercel.json`)

## Database (Supabase)

Changing the schema: edit `src/lib/db/schema.ts`, then `pnpm db:generate` and commit the new file in `drizzle/`. `pnpm dev` applies it locally.

Applying migrations to Supabase: `DATABASE_URL=<session pooler URL, port 5432> pnpm db:migrate`.

The Supabase project is in Paris (eu-west-3), and `vercel.json` runs the site's functions in Paris too (`cdg1`): every query is a round trip between the two, so they must stay together.

Every table has row level security on and no policies, so Supabase's Data API (the anon and authenticated keys) sees nothing. The site connects as the database owner.

Environment variables on Vercel:

| Name | Value |
|---|---|
| `DATABASE_URL` | Supabase's **transaction pooler** URL (port 6543), with `?sslmode=require` |
| `PASSWORD_HASH_SALT` | the old salt, to verify passwords hashed before 2026 |
| `RESEND_API_KEY` | a [Resend](https://resend.com) API key with sending access, for the account and password emails. Without it, `pnpm dev` prints the emails in the terminal instead |
| `CRON_SECRET` | any long random string (`openssl rand -hex 32`); Vercel sends it to the daily cron job |

Supabase's free plan pauses a project after a week without database activity, which would take the site down. A Vercel cron job (`vercel.json`) calls `/cron/daily` every morning: it deletes expired sessions, setup links and failed-login records, and that activity keeps the project awake. Vercel only runs cron jobs for the production deployment; its logs are under the project's *Cron Jobs* settings.

## Moving from MongoDB

`scripts/import-mongo.ts` copies the accounts, votes and still-valid setup links from the old MongoDB database, keeping ids so profile links keep working. It only reads MongoDB.

```bash
MONGO_URL=… DATABASE_URL=<session pooler URL> node scripts/import-mongo.ts --dry-run
MONGO_URL=… DATABASE_URL=<session pooler URL> node scripts/import-mongo.ts            # into an empty database
MONGO_URL=… DATABASE_URL=<session pooler URL> node scripts/import-mongo.ts --replace  # empties it first
```
