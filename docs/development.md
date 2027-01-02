# Development

How to run, test and deploy Inferoom. Back to the [README](../README.md).

<img src="readme/architecture.svg" alt="Architecture stack: React PWA, Cloudflare Pages, Supabase, Postgres with RLS" width="100%">

## Principles

**Built to be light.** Every route loads lazily, and the query cache is saved on the phone, so going back to a screen doesn't cost data. Each build checks gzipped size budgets and fails if one is over:

| Budget                                     | Limit (gzipped) |
| ------------------------------------------ | --------------- |
| First screen (everything loaded before it) | 260 kB          |
| App entry chunk                            | 45 kB           |
| All CSS                                    | 20 kB           |
| Any lazy chunk                             | 25 kB           |

**Free to run.** Everything fits the free tiers of Supabase and Cloudflare Pages. No paid APIs.

**No secrets in the browser.** The frontend only holds the public anon key. Anything privileged, such as account deletion, runs in a Supabase Edge Function.

**Ready for Android.** No server-only assumptions in the frontend, so the same codebase can be wrapped with Capacitor.

## Run it locally

Requirements: Node 20+ and npm. No Docker or local Supabase is needed; the app talks to a hosted Supabase project.

```bash
npm install
cp .env.example .env.local   # then fill in the values below
npm run dev                  # http://localhost:5173 (the port is fixed; OAuth redirects depend on it)
```

| Variable                 | Where it comes from                                    | Notes                                              |
| ------------------------ | ------------------------------------------------------ | -------------------------------------------------- |
| `VITE_SUPABASE_URL`      | Supabase → Project Settings → API → Project URL        | Required                                           |
| `VITE_SUPABASE_ANON_KEY` | Supabase → Project Settings → API → `anon` key         | Required. Public by design; RLS protects the data. |
| `VITE_SITE_URL`          | The deployed origin, e.g. `https://inferoom.pages.dev` | Optional locally. Used for absolute OG image URLs. |

Never put the service role key or the database password in a `VITE_` variable or in the repo.

### Scripts

| Script                 | What it does                                                   |
| ---------------------- | -------------------------------------------------------------- |
| `npm run dev`          | Dev server on port 5173                                        |
| `npm run build`        | Type-check, production build to `dist`, then the size budgets  |
| `npm run lint`         | ESLint (type-aware, strict, plus the design-scale rules)       |
| `npm run typecheck`    | TypeScript only                                                |
| `npm run format`       | Prettier write (`format:check` to verify)                      |
| `npm run check:colors` | Contrast and colour-blindness checks on the theme tokens       |
| `npm run db:types`     | Regenerate `src/lib/database.types.ts` from the linked project |
| `npm run seed:test`    | Fill the remote project with a test classroom                  |

## Database

Migrations live in `supabase/migrations/`, one per change. Never edit a migration that has been pushed; add a new one. Every function clients call gets an explicit `grant execute … to authenticated`.

```bash
npx supabase login                               # once per machine
npx supabase link --project-ref <project-ref>    # the xxxx in https://xxxx.supabase.co
npx supabase db push --remote --dry-run          # review what will run
npx supabase db push --remote                    # push (only from an approved branch)
npm run db:types                                 # then regenerate types and commit them
```

### RLS tests

The files in `supabase/tests/` are SQL scripts you paste into the Supabase SQL editor. Each one creates throwaway users, impersonates a creator, an admin, a moderator, a member and an outsider, stops at the first `FAIL n: …`, and rolls everything back.

| Test                          | Covers                                                 |
| ----------------------------- | ------------------------------------------------------ |
| `rls_phase0.sql`              | Classrooms, members, invites, profiles                 |
| `rls_creator.sql`             | Creator rank, who can manage whom, handing the role on |
| `rls_calendar.sql`            | Courses, routine slots, events, class changes          |
| `rls_calendar_realtime.sql`   | Realtime only delivers rows you're allowed to see      |
| `rls_announcements.sql`       | Posts, pins, categories, section audiences             |
| `rls_profiles.sql`            | Profile visibility between classmates                  |
| `rls_account_deletion.sql`    | Deleting an account and what happens to its classrooms |
| `classroom_avatars.sql`       | Avatar storage access                                  |
| `routine_alternate_weeks.sql` | Labs that repeat every other week                      |
| `routine_titles_labels.sql`   | Classes without a course, and class labels             |
| `function_privileges.sql`     | No function is callable without an explicit grant      |

## Deploy

Cloudflare Pages builds with `npm run build` and serves `dist`. Production deploys from `main` for now (a separate `release` branch is planned), and pull requests get preview URLs.

- Set `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY` and `VITE_SITE_URL` in the Pages project.
- `public/_redirects` provides the SPA fallback; `public/_headers` makes hashed assets immutable.
- `functions/join/[code].ts` is a Pages Function that writes the classroom name and member count into `/join/:code` link previews. On any failure it serves the default tags. Test it with `npx wrangler pages dev dist`.
- Add the production origin to Supabase Auth → URL Configuration and to the Google OAuth client's authorised origins.

## Project layout

```
src/
  app/          router, providers, route error boundary
  layouts/      app shell: sidebar, phone top bar, bottom nav
  features/     <feature>/{api,components,hooks}: announcements, calendar, routine, …
  components/   shared UI (shadcn in components/ui), brand, states
  lib/          Supabase client, query keys, DB types, helpers
  assets/brand/ final logo SVGs from Figma
functions/      Cloudflare Pages Functions (invite link previews)
supabase/
  migrations/   schema + RLS, one file per change
  functions/    Edge Functions
  tests/        RLS tests for the SQL editor
  seed/         test data
scripts/        build checks: size budgets, colour tokens
docs/           design notes and README artwork
```

The logo files in `src/assets/brand/` and `public/` are final exports from Figma: use them as they are, never redrawn or recoloured. The orbit artwork in `docs/readme/` is separate decoration drawn around the unchanged app icon.
