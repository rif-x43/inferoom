# Phase 0 report

What was built in the Phase 0 session (21–22 Dec 2026), branch by branch, with what was verified and what is still open.

Every work branch was squash-merged into `main` after `npm run build` and `npm run lint` passed, then deleted. `release` points at the bootstrap commit and has not been touched since.

| #   | Branch                                      | Commit on `main` |
| --- | ------------------------------------------- | ---------------- |
| 1   | bootstrap (direct to `main`, as instructed) | `f195dae`        |
| 2   | `chore/scaffold`                            | `4dd3cf7`        |
| 3   | `chore/brand-assets`                        | `7c7ea88`        |
| 4   | `chore/pwa`                                 | `7f18ddc`        |
| 5   | `db/core-schema`                            | `3830471`        |
| 6   | `feat/auth`                                 | `cc44c74`        |
| 7   | `feat/app-shell`                            | `e33f0a6`        |
| 8   | `chore/readme`                              | `8cbccc0`        |

---

## 1. Bootstrap

- The repo already existed with the GitHub remote (`rif-x43/inferoom`, commits "Initial commit" and "Delete LICENSE"), so `git init` was skipped and that history kept.
- First commit: `CLAUDE.md` (the updated version already on disk), `.gitignore` (node_modules, dist, `.env.local`, `.env*.local`, Supabase CLI temp folders) and the README stub.
- `release` created locally from that commit. It is not pushed.

## 2. Scaffold (`chore/scaffold`)

**Stack as installed** (newer majors than the plan assumed): React 19, Vite 8 (Rolldown), TypeScript 6, React Router 8, TanStack Query 5, Tailwind 4, ESLint 10, supabase-js 2, Supabase CLI 3 (as a dev dependency, run with `npx supabase`).

**Config**

- TypeScript strict plus `noUncheckedIndexedAccess`. `@/` alias in Vite, TypeScript and shadcn.
- ESLint uses `typescript-eslint` `strictTypeChecked`, react-hooks and react-refresh. `no-explicit-any` is an error.
- Prettier with the Tailwind class sorter. `.gitattributes` forces LF line endings, because Windows `autocrlf` was fighting Prettier.
- Dev server pinned to 5173 with `strictPort`.

**Theme:** Tailwind v4 tokens live in `src/styles/index.css`, dark-only for now.

- background `#07071A`, card `#0F0F26`, primary `#6366F1`, hover `#7C7CF8`, accent `#A5A5FA`, muted text `#9D9DC4`.
- Safe-area utilities and a `bg-brand-gradient` utility for the few places the gradient belongs.

**Fonts:** self-hosted variable Plus Jakarta Sans, with Noto Sans Bengali as the fallback. Bengali is limited by `unicode-range`, so it only downloads when Bangla text appears on screen.

**shadcn/ui:** button, input, label, dialog, alert-dialog, dropdown-menu, avatar, skeleton, sonner, input-otp, tabs, badge, separator, select.

- The CLI wrote them to a literal `@/` folder with broken imports. I moved them into `src/components/ui/` and fixed the imports.
- `next-themes` was dropped because the app is dark-only.

**Supabase:**

- `src/lib/supabase.ts`: a typed client using PKCE, with env vars checked at startup.
- `supabase init` produced `supabase/config.jsonc`, with local auth URLs pointed at `localhost:5173`. That file only affects local tooling, not your hosted project.

**Other files**

- `.env.example`
- `public/_redirects` (`/* /index.html 200`)
- `src/lib/queryClient.ts`: tuned for mobile data. Data counts as fresh for 60 s, there's no refetch on window focus, and RLS/DB errors are never retried.

## 3. Brand assets (`chore/brand-assets`)

**Logo**

- `vite-plugin-svgr` with an SVGO setup that keeps `viewBox` and prefixes IDs per file, so Figma gradient IDs can't collide when several logos are on one page.
- `<Logo variant="mark|lockup|tile|wordmark" decorative? />`: sized with a height class, labelled "Inferoom" unless `decorative`.
- `SplashScreen` uses the mark. It's the loading screen during startup, session restore and route chunk loads.

**`index.html`**

- Favicon, `apple-touch-icon` and `theme-color #07071A`.
- Default description and OG/Twitter tags using `og-image.png` (1200×630).
- A small Vite plugin turns `%SITE_URL%` into an absolute URL from `VITE_SITE_URL`, because share crawlers need absolute image URLs.

**Placement:** lockup in the desktop sidebar, on login and on the join page; mark in the phone top bar and the splash screen.

**Asset issues found**

| File                                  | Issue                                                             | Action taken                                                                                                                 |
| ------------------------------------- | ----------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------- |
| `Icon-dark.svg`, `Icon-gradient.svg`  | Capitalised names would break imports on Cloudflare's Linux build | Renamed to lowercase                                                                                                         |
| `pwa-192.png`                         | Missing                                                           | Plain `#0F0F26` placeholder (not a logo)                                                                                     |
| `apple-touch-icon.png`                | Missing                                                           | Plain `#0F0F26` placeholder (not a logo)                                                                                     |
| `pwa-512.png`, `pwa-maskable-512.png` | Actually 256×256                                                  | Manifest declares 512 so a re-export needs no code change. **Please re-export at 512.**                                      |
| `favicon.svg`                         | Identical to `mark.svg`: white ring, transparent                  | Wired as given. It will be invisible on light browser tabs; a version with a background (like `icon-gradient`) would fix it. |

`icon-gradient` and `icon-dark` are committed but not used yet. A `Logo` variant gets added when a screen needs one.

## 4. PWA (`chore/pwa`)

Done before the database so the manifest could use the brand PNGs straight away.

**Manifest:** name "Inferoom", standalone, portrait, theme and background `#07071A`, the PNG icons with the maskable one marked `maskable`.

**Service worker:** generated by Workbox.

- Precaches the app shell only: JS, CSS, HTML, SVG and the manifest.
- Fonts are cached the first time they're used, so Bengali still only downloads when needed.
- Install icons and the OG image are never precached.

**Updates:**

- A toast offers to reload when a new version is ready, instead of reloading silently, so nobody loses a half-typed form.
- Installed apps check for updates once an hour.

**`public/_headers` for Cloudflare:** hashed `/assets/*` are immutable for a year, and `sw.js` is `no-cache`.

No push notifications yet, as scoped.

## 5. Database (`db/core-schema`)

Six migrations in `supabase/migrations/`. **Not pushed yet.**

| Migration                             | Contents                                                                                                                                                                                                                                                          |
| ------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `…100000_enums_and_org`               | `classroom_role` enum; `set_updated_at()` trigger; `institutions` and `departments` (signed-in users can read them, no client writes)                                                                                                                             |
| `…100100_profiles`                    | `profiles` table and the signup trigger: name from Google `full_name`/`name`, else the part of the email before the @; avatar from `avatar_url`/`picture`, https only. **Email is not copied into profiles**, so classmates can't collect each other's addresses. |
| `…100200_classrooms`                  | `classrooms` (nullable institution/department), `classroom_members` (composite primary key, `user_id` points at profiles so PostgREST can embed them), `classroom_invites`; 8-character codes from an alphabet without 0, O, 1 and I, from `gen_random_bytes`     |
| `…100300_access_helpers_and_policies` | `is_member`, `has_role` and `shares_classroom_with`: security definer, stable, `search_path = ''`. All RLS policies, plus column-level grants.                                                                                                                    |
| `…100400_last_admin_guard`            | Trigger that stops the last admin from being demoted, removed or leaving. It allows deleting the whole classroom or the user's account, and locks the admin rows so two admins can't demote each other at the same moment.                                        |
| `…100500_classroom_rpcs`              | The RPCs below                                                                                                                                                                                                                                                    |

**Permissions model**

- Every table has RLS. Table privileges are revoked from `anon` and `authenticated`, then granted back only where needed.
- Writable columns are limited by grant: `classrooms(name, description)`, `classroom_members(role)`, `classroom_invites(revoked)`, `profiles(full_name, avatar_url)`.
- Clients can never insert classrooms or memberships directly; only the RPCs can.
- Policies use `(select auth.uid())`, so the user lookup runs once per query instead of once per row.

**RPCs**

| RPC                                             | Who                      | Does                                                                                                                                                   |
| ----------------------------------------------- | ------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `create_classroom(name, description?)`          | signed in                | Creates the classroom, makes the caller admin and creates a default invite, in one transaction. Capped at 25 classrooms per user as a free-tier guard. |
| `join_classroom(code)`                          | signed in                | Locks the invite row; does nothing if you're already a member; checks revoked, expiry and max uses; adds the membership and bumps `use_count`.         |
| `preview_invite(code)`                          | anyone, signed in or not | Returns only `name` and `member_count`, or no rows if the code is invalid.                                                                             |
| `regenerate_invite(id, expires_at?, max_uses?)` | admin                    | Revokes the active invite and issues a new one, atomically.                                                                                            |
| `my_classrooms()`                               | signed in                | Dashboard rows (classroom, your role, member count) in one round trip. Runs as the caller, so RLS applies.                                             |

Changing roles, removing members and leaving are plain table updates and deletes. RLS and the trigger enforce the rules.

**RLS test:** `supabase/tests/rls_phase0.sql` runs in the SQL editor.

- Users: admin, member, outsider and anonymous, impersonated with `set local role` and `request.jwt.claims`.
- 10 groups of checks: the signup trigger, anonymous preview only, outsider isolation, member escalation attempts, role management and the last-admin rule, a handover to a new admin, revoked and used-up invites, and leaving.
- It stops at the first `FAIL n:` and rolls everything back.

**Verified locally:** all migrations plus the test file ran clean on PGlite (Postgres compiled to WebAssembly) with a stub of Supabase's roles and `auth` schema.

- Mutation testing: four deliberate breaks (open classroom reads, no last-admin trigger, members allowed to update roles, open profile reads). Each one made the matching check fail.
- This is a strong signal but not proof for the hosted database. Run the file in the SQL editor after pushing.

**Types:** `src/lib/database.types.ts` is hand-written in the exact `supabase gen types` format so the frontend could typecheck. `npm run db:types` replaces it after you push.

## 6. Auth (`feat/auth`)

**Session handling**

- `AuthProvider` listens to `onAuthStateChange` and starts in a `loading` state, so the login screen never flashes for someone already signed in.
- On sign-out the query cache is cleared, so the next person on a shared phone can't see the previous user's classrooms.
- `useAuth()` returns the state. `useUser()` is for screens that are guaranteed to have a user.

**Google**

- `signInWithOAuth` with PKCE, `redirectTo: ${origin}/auth/callback` and `prompt=select_account`, which matters on shared phones and for people with several Google accounts.
- `/auth/callback` lets the client finish the PKCE exchange, then redirects. If Google returns an error, or the exchange fails (for example the link was opened in a different browser), it shows a clear error with a way back.

**Email code**, on `/login`:

- Step 1: email, then `signInWithOtp`.
- Step 2: a 6-digit input that auto-submits when complete and supports one-time-code autofill, then `verifyOtp({ type: 'email' })`. "Resend" has a 60 s countdown, and "Different email" goes back to step 1.
- Errors are mapped to plain messages: wrong or expired code, rate limited, invalid email, address not authorised (the default-SMTP limit), provider disabled, offline.

**Redirect after login**

- `RequireAuth` remembers where you were going in `sessionStorage`, which survives the round trip to Google.
- Only same-origin relative paths are accepted: no `//`, `/login` or `/auth/` paths, so the redirect can't be abused.
- A ref guard makes sure the stored path is used exactly once, even when React's StrictMode runs effects twice in development.

**Routing:** every screen loads lazily. A route error boundary catches crashes, and when a code chunk fails after a deploy it offers a reload. There's a 404 page.

**Bundle:** vendor code is split into its own chunks so an app deploy doesn't make phones re-download React or Supabase.

| Chunk     | gzip   |
| --------- | ------ |
| react     | 68 KB  |
| supabase  | 57 KB  |
| router    | 31 KB  |
| query     | 10 KB  |
| app entry | ~19 KB |

## 7. App shell (`feat/app-shell`)

**Layout**

- **Desktop:** a 280 px sidebar with the lockup, the current classroom's sections (plus Settings for admins), the classroom list with Create and Join, and an account menu at the bottom.
- **Phone:** a sticky top bar (mark, title, avatar menu) and, inside a classroom, a floating pill bottom nav with Calendar, Routine, Notices, Chat and More. Safe-area padding is applied everywhere.

**Data:** `my_classrooms()` is one cached query shared by the dashboard, the sidebar and each classroom's header and role.

**Routes**

| Route                                            | Screen                                                                           |
| ------------------------------------------------ | -------------------------------------------------------------------------------- |
| `/login`, `/auth/callback`                       | Auth (public)                                                                    |
| `/join/:code`                                    | Public preview (name, member count); "Sign in to join" or "Join classroom"       |
| `/`                                              | Your classrooms: cards with role badge and member count; Create / Join with code |
| `/c/:id` + `/routine`, `/announcements`, `/chat` | Placeholder sections, each with its own URL                                      |
| `/c/:id/more`                                    | Classroom info, your role, Settings link (admins), Leave                         |
| `/c/:id/settings`                                | Admin only: invite panel, members, details form, danger zone                     |

**Dialogs and panels**

- **Create classroom:** name (2–80 characters) and an optional description. Afterwards it opens Settings so the admin can share the invite right away.
- **Join with code:** accepts any case and dashes ("abcd-2345"), and shows server errors inline.
- **Invite panel:**
  - the code shown as `ABCD-2345` with its status (expiry and uses, with expired and used-up states)
  - copy link, native share sheet where available, and a QR code (a 4 KB lazy chunk, drawn as a React SVG path)
  - "New code" with expiry (never, 1, 7 or 30 days) and a use limit (none, 10, 50, 100 or 200), and Revoke behind a confirm
- **Members:** sorted admins, then moderators, then members, then by name; search appears above 8 members.
  - Admins get a menu on each other member: make admin, moderator or member, or remove (with a confirm).
  - Error toasts surface the database's own messages, for example the last-admin rule.
- **Danger zone:** delete only after typing the classroom's exact name.

**Silent RLS failures:** a write blocked by RLS updates zero rows instead of failing. Every write asks for the affected rows back and raises a readable error when there are none, so blocked writes never look like they worked.

**Screen states:** every screen has loading skeletons, an error state with retry, and an empty state.

## 8. README (`chore/readme`)

Covers setup, the env var table, linking the CLI, pushing migrations (dry run first), generating types, running the RLS test, the scripts, Cloudflare Pages deploy notes (`release` branch, `dist`, env vars, auth URLs) and the project layout.

---

## Verification summary

| Check                                                     | Result                                                               |
| --------------------------------------------------------- | -------------------------------------------------------------------- |
| `npm run build` (typecheck + build)                       | Pass, zero type errors                                               |
| `npm run lint`                                            | Pass, zero errors                                                    |
| Prettier                                                  | Clean                                                                |
| Migrations + RLS test on PGlite                           | Pass; 4 deliberate breaks each caught                                |
| `/login` in Chrome (desktop)                              | Renders correctly; lockup alignment bug found and fixed              |
| Protected route signed out (`/c/123`)                     | Redirects to `/login`                                                |
| `/join/:code` before schema push                          | Shows the error state (RPC doesn't exist yet), as expected           |
| Phone layout                                              | **Not checked in a browser** (Chrome wouldn't resize to phone width) |
| Google / email code / create / join / promote, end to end | **Not run.** Needs the pushed schema and your accounts.              |
| RLS test on hosted Supabase                               | **Not run.** Needs the pushed schema.                                |

## Still open

1. **You run the commands that need your login and DB password:** `npx supabase login`, `link`, `db push --dry-run`, `db push`, then `npm run db:types`.
2. **Run `supabase/tests/rls_phase0.sql`** in the SQL editor.
3. **Walk the done-means flow** on `localhost:5173`: Google and email code, create a classroom, join from a second browser profile, promote to moderator.
4. **Brand:** re-export the 512 px PNGs, send `pwa-192.png` and `apple-touch-icon.png`, and decide on the favicon.
5. **Not built yet:**
   - The Cloudflare Pages Function that puts the classroom name into `/join/:code` share previews. It needs the pushed `preview_invite`.
   - Framer Motion is installed but nothing uses it yet.
6. **Possible saving:** loading the Supabase clients separately (auth + PostgREST now, realtime and storage when needed) could save about 25 KB gzipped. Not done, to keep things simple.

## Free-tier flags

- **Email codes won't reach real users yet.** Supabase's built-in email only sends to your project's team members, about 2 per hour. Set up custom SMTP before launch; Resend (about 100 a day) or Brevo (300 a day) are free.
- **The free Supabase project pauses after about 7 days with no activity.** Watch it over semester breaks.
- **Pages Functions free tier: 100,000 requests a day** (shared with any Workers on the account; it resets at 00:00 UTC). The `/join/:code` preview function (added after Phase 0, branch `chore/join-preview`) is the only function, and Pages generates `_routes.json` so only `/join/*` requests invoke it. Static assets and every other route are free and unlimited. Each invocation makes at most one Supabase call, and results are edge-cached for 5 minutes. If the daily limit is ever hit, `/join/*` requests fail until the reset, so watch usage if invite links start being shared widely.
- **`VITE_SITE_URL`** must be set in Cloudflare Pages so share previews get an absolute image URL. It's the only new env var.

## Next: Calendar data model (proposal)

- **`calendar_events`:** one-off items.
  - Kind: class, exam, deadline, event or holiday.
  - Start and end time, all-day flag, location.
  - Status: scheduled, cancelled or rescheduled.
  - `source_type` / `source_id` linking back to an exam, assignment or routine slot, so those features feed in without copying data.
- **`routine_slots`:** the weekly pattern. **`routine_exceptions`:** per-date changes such as cancelled, room changed or teacher late. Both are expanded into dates when read, never stored for every week, which keeps the database small.
- **`calendar_range(classroom_ids[], from, to)`:** one RPC that merges both into a single list. It powers the calendar now and the Today dashboard later.
- **Access:** members read; moderators and admins write.
- **Time zone:** stored with time zone, with a per-classroom time zone defaulting to Asia/Dhaka.

**Open question:** is one classroom one section, or a batch with sections A and B inside it? That decides whether routine slots need a `section` column.

---

# Phase 1 report

What was built in the Phase 1 session (22 Dec 2026), branch by branch, with what was verified and what is still open. Phase 1 so far covers items 1–4 of the work order plus the routine Day and Week views; the calendar screen (item 5) is next.

Same flow as Phase 0: every work branch was squash-merged into `main` after `npm run build`, `npm run lint` and Prettier passed, then deleted, and `main` was pushed. Migrations were pushed to the hosted database by you, from the branch that added them. `release` has still not been touched.

| #   | Branch                 | Commit on `main`                      |
| --- | ---------------------- | ------------------------------------- |
| 0   | housekeeping           | `3b320e1`                             |
| 1   | `chore/real-types`     | `1b76d33`, `0a447e2`                  |
| 2   | `chore/join-preview`   | `96503e8`                             |
| 3   | `db/calendar`          | `67a7fd5`                             |
| 4   | `feat/routine-editor`  | `212ed72`                             |
| 5   | `feat/routine-views`   | `e72d2cb`                             |
| 6   | `db/calendar-realtime` | **not merged** (`e66480a`, `cf5bdca`) |

---

## 0. Housekeeping (`3b320e1`)

- Supabase CLI 3 needs `--remote` for `db push` and `gen types`. `package.json` (`db:types`) and the README were updated.
- Your re-exported brand files were committed: `favicon.svg` (now on a dark tile, so it shows on light tabs), `pwa-192.png`, `apple-touch-icon.png` and `pwa-512.png`, all at their correct sizes.

## 1. Real types (`chore/real-types`)

- After you pushed the Phase 0 schema, `npm run db:types` replaced the hand-written `src/lib/database.types.ts` with the generated file.
- Code now types against the generated file with no casts: the classrooms API, the members list, `roles.ts`, the sonner toaster, and a small `css-custom-properties.d.ts` so CSS variables in `style` props typecheck.

## 2. Invite link previews (`chore/join-preview`)

**`functions/join/[code].ts`:** a Cloudflare Pages Function, the only server code in the app.

- WhatsApp and Messenger don't run JavaScript, so the function puts the classroom name and member count into `index.html`'s meta tags for `/join/:code`. The SPA still boots from the same HTML.
- It checks the code format first, then calls `preview_invite` with the public anon key. The lookup times out after 1.5 s, and results are edge-cached for 5 minutes.
- Any failure (bad code, timeout, Supabase down) serves the default tags, so the page always works.
- `tsconfig.functions.json` typechecks the function separately from the app.

## 3. Calendar database (`db/calendar`)

Six migrations, **pushed by you**, plus `supabase/tests/rls_calendar.sql`, **run by you on the hosted database and passing**.

| Migration                             | Contents                                                                                                                                                                                                                                                                 |
| ------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `…110000_classroom_calendar_settings` | Adds `timezone` (default `Asia/Dhaka`, validated) and `week_start` (default Saturday) to `classrooms`. **Touches a Phase 0 table**: new columns only, approved by you. Admins edit them through the existing settings policy.                                            |
| `…110100_courses_and_sections`        | `courses` (code, title, teacher, one of 8 colours; code unique per classroom) and `sections` with one level of sub-sections (lab groups A1, A2 under A)                                                                                                                  |
| `…110200_routine`                     | `routine_slots`: the weekly pattern (weekday, start and end time, room, teacher, section, effective dates, at most 400 days). `routine_exceptions`: per-date changes (cancelled, room changed, late 1–180 min, rescheduled), checked against the real weekday and dates. |
| `…110300_calendar_events`             | One-off items: class, exam, deadline, event or holiday; scheduled, tentative or cancelled; optional course, section and location; at most 62 days long                                                                                                                   |
| `…110400_calendar_access`             | Adds `classroom_members.section_id` (**Phase 0 table, migration shown to you first**), `set_my_section()`, the section-scope helpers, and RLS for every new table: members read, moderators and admins write                                                             |
| `…110500_calendar_range`              | `calendar_range(classroom_ids[], from, to, section_filter)`: expands the routine into dates in the classroom's time zone, applies exceptions and holidays, merges events, and filters by section. Capped at 62 days and 50 classrooms.                                   |

**Section scoping:** someone in lab group A1 sees whole-batch items, A items and A1 items, but not A2 or B. `section_filter` can be `mine` (default), `all`, or one section.

**RLS test:** `supabase/tests/rls_calendar.sql` has 10 groups of checks (admin, moderator, two members in different sections, outsider). It passed on the hosted database (run by you). On PGlite it passed together with the Phase 0 test, and nine deliberate breaks were each caught.

## 4. Routine editor (`feat/routine-editor`)

**Page:** `/c/:id/routine`, which replaced the Phase 0 placeholder. One request loads the time zone, week start, courses, sections and classes.

**Tabs** (moderators and admins; members only see the routine):

| Tab      | What it does                                                                                                                                                       |
| -------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Routine  | Weekday × time grid. Tap empty time to add a class, tap a class to edit it. The first class asks for semester dates; "Edit dates" moves every full-semester class. |
| Courses  | Add or edit code, title, usual teacher and colour. A course still used in the routine can't be deleted, and the message says why.                                  |
| Sections | Add sections and lab groups under them. A section with lab groups can't be moved under another one.                                                                |

**Members:**

- On first visit they pick their section (once per classroom, stored on their membership). "You're in A1 · Change" lets them switch later.
- A filter shows My classes, All sections or one section. The default is "mine" for members and "all" for editors.

**Errors:** database errors are turned into plain messages, for example "A course with this code already exists." Delete buttons use a confirm that stays open if the delete fails.

## 5. Routine Day and Week views (`feat/routine-views`)

Built from your request: everyone sees all 7 days on phone, plus a bento-style daily view as an Inferoom signature.

**Day view** (default for members):

- Day pills Sat–Fri, with a dot on today.
- **Hero tile:** on today it shows "Now · ends in X" with a progress bar, or "Next up · in X", or "That's a wrap". Other days show the class count.
- **Stats tile:** classes, time on campus (first start to last end), and the longest break.
- **Class tiles:** course colour, code, title, time, room, teacher and section. The current class gets a NOW badge, and finished ones dim with a check. Tiles always fill their row (2 columns on phone, 4 on desktop); classes of 2 h or more go double-width on desktop.
- Editors get an "Add a class" tile.

**Week view** (default for editors):

- **Phone:** one row per day with the classes as coloured chips, and today highlighted. Tapping a day opens it in the Day view. Empty days say "Free day".
- **Desktop:** the editor grid.

**Clock:** `useZonedNow` ticks every 30 s and when the tab becomes visible again, always in the classroom's time zone, not the phone's.

**Bundle:** the routine page is its own lazy chunk, 14.4 KB gzipped.

## 6. Live calendar updates (`db/calendar-realtime`, not merged)

**Migration `20261223090000_calendar_realtime`, applied to the hosted database.**

- Triggers on `routine_slots`, `routine_exceptions` and `calendar_events` send a tiny private broadcast (`{"table", "op"}`, about 40 bytes) to the topic `calendar:<classroom_id>`. Open calendars refetch when they get it.
- Only that classroom's members may receive it (`can_receive_calendar_topic` plus a policy on `realtime.messages`). There's no insert policy, so nobody can send fake messages.
- If sending fails, the write still goes through.
- Rows are never streamed, so nothing bypasses table RLS, and deletes are covered. The usual `postgres_changes` approach can't filter deletes by classroom.

**Test:** `supabase/tests/rls_calendar_realtime.sql` (members receive, outsiders and anonymous users don't, members can't broadcast, writes send exactly one message each, messages carry no row data). It passes on PGlite, and six deliberate breaks were each caught.

**Hosted run:** your first run failed at check 1a with 0 messages. A diagnostic showed every part of the migration is in place, but `realtime.messages` had **no daily partitions**: Supabase's Realtime service creates them only once something connects. Fixes:

- I opened one Realtime connection with the anon key so Supabase creates them.
- The test now stops with a clear "SETUP:" message when the partitions are missing, instead of a misleading FAIL.

---

## Where things live (page → code)

| Page / route                  | What's on it                                                   | Code                                                                                                                                    |
| ----------------------------- | -------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------- |
| `/join/:code` (link preview)  | Classroom name and member count in WhatsApp/Messenger cards    | `functions/join/[code].ts`                                                                                                              |
| `/c/:id/routine`              | Tabs, section line and filter, Day/Week switch                 | `src/features/routine/components/RoutinePage.tsx`, `RoutineView.tsx`                                                                    |
| ↳ Day view                    | Bento: hero, stats, class tiles                                | `RoutineDayBento.tsx`, `model.ts` (`summarizeDay`, `packSpans`), `src/hooks/useZonedNow.ts`                                             |
| ↳ Week view                   | Phone list / desktop grid                                      | `RoutineWeekList.tsx`, `RoutineGrid.tsx`                                                                                                |
| ↳ Class add/edit              | Course, section, day, times, room, teacher, semester dates     | `SlotDialog.tsx`, `SemesterDialog.tsx`                                                                                                  |
| `/c/:id/routine?tab=courses`  | Course list and dialog                                         | `CoursesPanel.tsx`, `CourseDialog.tsx`                                                                                                  |
| `/c/:id/routine?tab=sections` | Sections and lab groups                                        | `SectionsPanel.tsx`, `SectionDialog.tsx`                                                                                                |
| First visit to a routine      | "Which section are you in?"                                    | `SectionPickerDialog.tsx`                                                                                                               |
| `/c/:id` (Calendar tab)       | **Still the Phase 0 placeholder**; the calendar screen is next | `src/features/classrooms/components/ClassroomSections.tsx`                                                                              |
| Data layer                    | Queries and mutations for the routine                          | `src/features/routine/api/schedule.ts`, `hooks/useSchedule.ts`, `src/lib/queryKeys.ts`                                                  |
| Shared helpers                | Time zone and time formatting, DB error messages, roles        | `src/lib/time.ts`, `src/lib/errors.ts` (`dbErrorMessage`), `src/lib/roles.ts` (`canModerate`), `src/components/ConfirmDeleteButton.tsx` |

---

## Session log

Problems hit along the way, and what was done about each.

| Problem                                                                              | What happened / fix                                                                         |
| ------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------- |
| CLI 3 rejected `db push` / `gen types` without `--remote`                            | Scripts and README updated (`3b320e1`)                                                      |
| `.wrangler/tmp` files broke ESLint after testing the Pages Function locally          | `.wrangler` added to ESLint ignores                                                         |
| PostgreSQL can't rename function parameters with `create or replace`                 | Test-only breaks kept the original parameter names                                          |
| The dev server served stale code after some file writes (the routine page was blank) | Touching the changed files made Vite reload. The Vite process you started was left running. |
| Browser clicks by screen position missed after the window height changed             | Switched to clicking by element reference. Checked afterwards that nothing stray was saved. |
| On phone, a long lab tile wrapping to the next row left a hole                       | Added `packSpans`, so tiles always fill their row                                           |
| "On campus" time range was cut off on phone                                          | It wraps now                                                                                |
| Realtime test failed on the hosted DB with 0 messages                                | No `realtime.messages` partitions yet; see section 6                                        |

**Test data:** a classroom called **"Inferoom test"** was created in your account (approved by you) to click-test with real saves. It's kept until the calendar has been tested there, then deleted. Your real classrooms were not written to.

---

## Verification summary

| Check                                                         | Result                                                                                            |
| ------------------------------------------------------------- | ------------------------------------------------------------------------------------------------- |
| `npm run build`, `npm run lint`, Prettier                     | Pass on every merged branch                                                                       |
| `rls_calendar.sql` on the hosted DB                           | **Pass** (run by you)                                                                             |
| `rls_phase0.sql` + `rls_calendar.sql` on PGlite               | Pass; 9 deliberate breaks each caught                                                             |
| `rls_calendar_realtime.sql` on PGlite                         | Pass; 6 deliberate breaks each caught                                                             |
| `rls_calendar_realtime.sql` on the hosted DB                  | **Not passing yet**: waiting for the Realtime partitions (section 6)                              |
| Routine editor, end to end in "Inferoom test"                 | Pass: add, edit and delete courses, sections and classes; error messages; section picker; filters |
| Day and Week views at desktop width and at 390 px phone width | Pass, with the two layout fixes above                                                             |
| Bangla course titles                                          | Render correctly in tiles, chips and dialogs                                                      |
| Anon key probe of the realtime migration                      | Function exists and refuses anonymous callers, as designed                                        |

## Still open

1. **Realtime:** run the diagnostic again and check `newest_partitions` isn't empty, then rerun `supabase/tests/rls_calendar_realtime.sql`. When it passes: merge `db/calendar-realtime` and run `npm run db:types`.
2. **Calendar screen (`feat/calendar`):**
   - phone agenda and month view, desktop week and month view
   - section filter and course colours
   - cancelled, moved, late and room-changed items shown clearly
   - a bottom sheet (phone) or popover (desktop) for each item
   - moderator one-tap Cancel / Room changed / Late / Reschedule with undo
   - event dialogs, live updates, empty, loading and error states
3. **Delete "Inferoom test"** after the calendar has been tested there.
4. **Brand:** `pwa-maskable-512.png` is still 256×256. Please re-export it at 512.
5. **Semester dates** are worked out from the routine classes, not stored. Proper `semester_start` / `semester_end` fields would be a small migration, your call.
6. **Cleanup:** the `cn` npm package is installed but unused.
7. **Workflow question:** should work branches be pushed to GitHub with a pull request into `main` before merging?

## Free-tier flags

- **Realtime (free tier: 200 concurrent connections, 2 million messages a month).** Each calendar change sends one message to each open calendar in that classroom. A batch of about 60 with a few hundred changes a month stays far below the limits. Concurrent connections matter more: each open calendar tab is one.
- **`calendar_range` is capped at 62 days and 50 classrooms** per call, so one request can't get expensive.
- Phase 0 flags still apply: custom SMTP before launch, the project pauses after about 7 days of inactivity, `VITE_SITE_URL` in Cloudflare Pages, and the Pages Functions limit of 100,000 requests a day.
