<div align="center">

<a href="https://inferoom.pages.dev">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="src/assets/brand/lockup.svg">
    <source media="(prefers-color-scheme: light)" srcset="src/assets/brand/lockup-dark.svg">
    <img src="src/assets/brand/lockup.svg" alt="Inferoom" width="340">
  </picture>
</a>

### Your whole class, in one place.

A free classroom organiser for university classes: calendar, routine, announcements and roles,<br>
in one fast, installable app built for phones on mobile data.

<a href="https://inferoom.pages.dev"><img src="https://img.shields.io/badge/Open_Inferoom-inferoom.pages.dev-6366F1?style=for-the-badge&labelColor=07071A" alt="Open Inferoom at inferoom.pages.dev"></a>

<img src="https://img.shields.io/badge/React-19-7C7CF8?style=flat-square&logo=react&logoColor=white&labelColor=0F0F26" alt="React 19">
<img src="https://img.shields.io/badge/TypeScript-strict-7C7CF8?style=flat-square&logo=typescript&logoColor=white&labelColor=0F0F26" alt="TypeScript, strict">
<img src="https://img.shields.io/badge/Vite-8-7C7CF8?style=flat-square&logo=vite&logoColor=white&labelColor=0F0F26" alt="Vite 8">
<img src="https://img.shields.io/badge/Supabase-Postgres_+_RLS-7C7CF8?style=flat-square&logo=supabase&logoColor=white&labelColor=0F0F26" alt="Supabase, Postgres and RLS">
<img src="https://img.shields.io/badge/Cloudflare-Pages-7C7CF8?style=flat-square&logo=cloudflarepages&logoColor=white&labelColor=0F0F26" alt="Cloudflare Pages">
<img src="https://img.shields.io/badge/PWA-installable-7C7CF8?style=flat-square&logo=pwa&logoColor=white&labelColor=0F0F26" alt="Installable PWA">

<br><br>

<img src="docs/readme/hero.svg" alt="The Inferoom icon floating inside three tilted orbits" width="100%">

</div>

## Why Inferoom

Class information lives in a dozen Messenger groups, a routine photo from week one and whatever the CR said in the corridor. Inferoom puts it in one place, made for how a university batch actually runs: sections and lab groups, alternate-week labs, a CR who needs to say "class cancelled" in one tap, and classmates on cheap Android phones with a few hundred MB of data a month.

It started with **AUST CSE, batch Inference 54**, and is being built for real daily use this semester. Reliability, speed and low data usage come before flashy features.

<p align="center"><img src="docs/readme/divider.svg" alt="" width="100%"></p>

## What's inside

<table>
<tr>
<td width="50%" valign="top">

### 📅 Calendar

The heart of the app. Classes, exams, deadlines and events on one month grid, with a day panel and filters. Every routine class lands on the calendar automatically, through the semester.

</td>
<td width="50%" valign="top">

### 🕘 Routine

Daily (the default) and weekly views per section. Courses, teachers, rooms and lab groups, including labs that alternate weeks. A CR marks a class **cancelled**, **room changed** or **late** for one date and everyone sees it.

</td>
</tr>
<tr>
<td valign="top">

### 📣 Announcements

Pinned and normal posts, with categories (class, exam, urgent), links and an audience: the whole class or one section. A red dot shows when something new arrives.

</td>
<td valign="top">

### 🏠 Dashboard

A home for each classroom: what's on now and next, today's classes and changes, and what's coming up.

</td>
</tr>
<tr>
<td valign="top">

### 🔗 Invites

Join with a link, a QR code or a short code. Invite links preview properly in Messenger and WhatsApp, showing the classroom name and member count.

</td>
<td valign="top">

### 🛡️ Roles

Creator, admin, moderator and member, per classroom, enforced by the database (more below).

</td>
</tr>
<tr>
<td valign="top">

### 🌗 Dark first, light too

Built dark-first, with a full light theme. Plus Jakarta Sans for Latin and Noto Sans Bengali for Bangla, so English, Bangla and Banglish all render cleanly.

</td>
<td valign="top">

### 🔒 Privacy by default

No passwords: sign in with Google or a one-time email code. Your data stays inside your classrooms, and you can delete your account yourself.

</td>
</tr>
</table>

## Roles, as orbits

<img src="docs/readme/roles.svg" alt="Roles as orbits: creator at the centre, then admin, moderator and member" width="100%">

Each role can do everything the roles below it can. Admins only act on roles below their own, and only the creator manages admins. The creator can't be removed. If the creator leaves, the role passes on automatically: to the earliest admin, then moderator, then member. A creator who is the last member deletes the classroom instead.

All of this lives in **Postgres row-level security**. The UI only hides buttons; the database decides.

<p align="center"><img src="docs/readme/divider.svg" alt="" width="100%"></p>

## How it's built

<img src="docs/readme/architecture.svg" alt="Architecture stack: React PWA, Cloudflare Pages, Supabase, Postgres with RLS" width="100%">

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

## Roadmap

- [x] Classrooms, invites (link, QR, code) and roles
- [x] Calendar, routine with live class changes, dashboard
- [x] Announcements with categories, pins and section audiences
- [ ] Exam tracker: CT, quiz, mid, final and lab, with syllabus and countdowns
- [ ] Assignments with a personal "done" checkbox
- [ ] Polls with live results
- [ ] Chatboard with threads and a resource channel for Drive links
- [ ] Forms with CSV export
- [ ] Web push notifications, then a Capacitor Android app

<p align="center"><img src="docs/readme/divider.svg" alt="" width="100%"></p>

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

The logo files in `src/assets/brand/` and `public/` are final exports from Figma: use them as they are, never redrawn or recoloured. The orbit artwork in this README is separate decoration drawn around the unchanged app icon.

<br>

<div align="center">
<img src="src/assets/brand/icon-gradient.svg" alt="" width="56">

<sub>Made by <b>Arena Labs</b> for AUST CSE · Inference 54</sub><br>
<sub><a href="https://inferoom.pages.dev">inferoom.pages.dev</a></sub>
</div>
