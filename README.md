# Inferoom

Free classroom organizer for university classes, by Arena Labs.
React + Vite + TypeScript, Supabase (Auth, Postgres + RLS), Cloudflare Pages. Installable PWA.

## Setup

Requirements: Node 20+ and npm. No Docker or local Supabase is needed; the app talks to the hosted project.

```bash
npm install
cp .env.example .env.local   # then fill in the values below
npm run dev                  # http://localhost:5173 (port is fixed; OAuth redirects depend on it)
```

### Environment variables

| Variable                 | Where it comes from                                    | Notes                                              |
| ------------------------ | ------------------------------------------------------ | -------------------------------------------------- |
| `VITE_SUPABASE_URL`      | Supabase → Project Settings → API → Project URL        | Required                                           |
| `VITE_SUPABASE_ANON_KEY` | Supabase → Project Settings → API → `anon` key         | Required. Public by design; RLS protects the data. |
| `VITE_SITE_URL`          | The deployed origin, e.g. `https://inferoom.pages.dev` | Optional locally. Used for absolute OG image URLs. |

Never put the service role key or the database password in any `VITE_` variable or in the repo.

## Database

Migrations live in `supabase/migrations/`, one per change. Never edit a migration that has been pushed; add a new one.

### Link the CLI (once per machine)

The Supabase CLI (v3) is a dev dependency, so use it through `npx`. It targets a local Docker stack by default; pass `--remote` to use the linked project.

```bash
npx supabase login                               # opens the browser for an access token
npx supabase link --project-ref <project-ref>    # asks for the database password
```

The project ref is the `xxxx` in `https://xxxx.supabase.co`.

### Push migrations

Push only from a branch that has been approved for it.

```bash
npx supabase db push --remote --dry-run   # review what will run
npx supabase db push --remote             # asks for the database password
```

### Generate types

After every pushed schema change:

```bash
npm run db:types    # writes src/lib/database.types.ts
```

Commit the regenerated file with the change that needed it.

### RLS tests

Open `supabase/tests/rls_phase0.sql`, paste it into the Supabase SQL editor and run it. It creates throwaway users, impersonates an admin, a member, an outsider and an anonymous visitor, and checks that:

- outsiders and anonymous visitors can't read classrooms, members, invites or profiles
- members can't change roles, settings or invites
- the last admin can't be demoted, removed or leave
- invites respect revocation, expiry and max uses; joining twice is a no-op

It stops at the first `FAIL n: ...` and rolls everything back. A passing run ends with `All Phase 0 RLS checks passed`.

## Scripts

| Script             | What it does                              |
| ------------------ | ----------------------------------------- |
| `npm run dev`      | Dev server on port 5173                   |
| `npm run build`    | Type-check and production build to `dist` |
| `npm run lint`     | ESLint (type-aware, strict)               |
| `npm run format`   | Prettier write                            |
| `npm run db:types` | Regenerate Supabase types                 |

## Deploy (Cloudflare Pages)

- Production branch: `release`. `main` is for integration only.
- Build command `npm run build`, output directory `dist`.
- Set `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY` and `VITE_SITE_URL` in the Pages project.
- `public/_redirects` provides the SPA fallback; `public/_headers` makes hashed assets immutable.
- `functions/join/[code].ts` is a Pages Function: it writes the classroom name and member count into `/join/:code` link previews (title, description, OG/Twitter tags). It reads `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` from the Pages environment, so no extra variables are needed. On any failure it serves the default tags.
- Test it locally with `npx wrangler pages dev dist` after `npm run build` (pass the two variables with `--binding NAME=value`).
- Add the production origin to Supabase Auth → URL Configuration (Site URL and Redirect URLs) and to the Google OAuth client's authorized origins.

## Project layout

```
src/
  app/          router, providers, route error boundary
  layouts/      app shell: sidebar, phone top bar, bottom nav
  features/     <feature>/{api,components,hooks}
  components/   shared UI (shadcn in components/ui), brand, states
  lib/          supabase client, query keys, DB types, helpers
supabase/
  migrations/   schema + RLS, one file per change
  tests/        SQL tests to run in the SQL editor
```

Brand assets are final Figma exports in `src/assets/brand/` and `public/`. Don't redraw or recolour them.
