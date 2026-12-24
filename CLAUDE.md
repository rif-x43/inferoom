# Inferoom

Free classroom organizer for university classes. First users: AUST CSE batch Inference 54, then the AUST CSE department, later other institutions. Goal: real daily use this semester. Reliability, speed and low data usage matter more than flashy features.

Owner: Arena Labs (solo dev Rif). Knows React well, comfortable with TypeScript and SQL. Explain decisions briefly and skip the basics.

## Hard rules
- **Free to run.** Everything must fit the free tiers (Supabase, Cloudflare Pages). No paid APIs. Flag anything that could hit a limit or cost money.
- **Permissions live in the database.** Every table has Supabase RLS. The UI only hides things; it never enforces them.
- **No secrets in the frontend.** Push sending, invite handling and AI calls go in Supabase Edge Functions. The frontend only gets the anon key.
- **Capacitor-friendly.** No server-only assumptions in the frontend. Phase 2 wraps this same codebase as an Android app.
- **Keep v1 scoped.** Flag scope creep before building it.
- If a request is vague or conflicts with this file, ask one short question before building.

## Stack
- React + Vite + TypeScript (strict), React Router, TanStack Query, Tailwind CSS, shadcn/ui, Framer Motion (subtle only)
- Supabase: Auth (Google OAuth + email OTP, no passwords), Postgres + RLS, Realtime (chat, polls, live status), Storage (compress images on upload; link-based resources such as Google Drive are fine)
- Cloudflare Pages: SPA fallback routing, plus a Pages Function that serves OG meta for `/join/:code` so invite links preview well in Messenger and WhatsApp
- Fallback storage: Cloudflare R2
- Phase 1: installable PWA with web push. Phase 2: Capacitor Android app (FCM, camera, file picker, deep links)

## Domain
- A user signs in, lands on a personal dashboard of all their classrooms, and can create or join one (invite link, QR or code).
- Roles are per classroom:
  - **admin**: creates the classroom, manages settings, promotes and demotes moderators, can do everything
  - **moderator**: posts announcements, polls, routine and exam changes, resources; moderates chat
  - **member**: reads, votes, chats, submits forms, uploads to shared resources (moderated)
- Data model must allow `institution` → `department` → `classroom` later without a rewrite (nullable FKs now). Don't build multi-institution features yet.

## v1 features (build order roughly top to bottom once the foundation exists)
1. Calendar per classroom. This is the core of the app: classes, exams, deadlines and events all show up here.
2. Routine: daily (most preferable) & weekly class routine per section; one-tap CR status updates ("cancelled", "room changed", "sir is late") that push to everyone
3. Announcements: pinned and normal, categories (class, exam, urgent), "mark as seen", CR sees who hasn't seen an important post and can nudge them
4. Exam tracker: CT, quiz, mid, final, lab, with dates, syllabus and countdowns
5. Assignments: deadline, details, attachments, a personal "done" checkbox
6. Polls: single or multi choice, anonymous option, deadline, live results
7. Chatboard: threads and replies, pinned messages, moderation, plus a Discord-style resource channel for Drive links (instead of a full resource library for now)
8. Forms: text, choice and file-link fields, with CSV export
9. Today dashboard: today's classes, status changes, deadlines in the next few days, upcoming exams and unread announcements, across all classrooms

Later (plan for them, don't build yet): syllabus tracker, time finder, anonymous question box, attendance self-tracker, exam-season mode, optional free-tier AI helpers.

## Design
- Dark-first. Background ~#07071A, surfaces ~#0F0F26, primary indigo/periwinkle #6366F1 → #7C7CF8, lavender accent #A5A5FA, white text with muted grey-lavender for secondary text
- Navy-to-indigo gradient used sparingly: logo, hero areas, primary buttons, active states
- Minimal and sleek, big confident headings, lots of breathing room, rounded corners, pill-shaped navigation
- Desktop: left sidebar for classroom actions. Phone: bottom navigation, safe areas respected
- **Brand assets are final and come from Figma. Never redraw, recolour or retype the logo.**
  - UI SVGs live in `src/assets/brand/`: `mark.svg` (white ring + orbit dot, no background), `icon-gradient.svg`, `icon-dark.svg`, `lockup.svg` (mark + wordmark), `lockup-tile.svg` (tile + wordmark), `wordmark.svg`. Import them as React components with `vite-plugin-svgr`.
  - Public files live in `public/`: `favicon.svg`, `pwa-192.png`, `pwa-512.png`, `pwa-maskable-512.png`, `apple-touch-icon.png`, `og-image.png`. Use these in the PWA manifest, `index.html` and the invite-link OG meta.
  - Where each goes: `lockup.svg` in the desktop sidebar header and on landing/login; `mark.svg` in the phone top bar and on loading/splash screens; `icon-gradient.svg` for app-icon-style spots.
  - If an asset is missing, use a neutral placeholder and tell me. Don't make one up.
- Font: Plus Jakarta Sans (fallback Poppins). The wordmark is an SVG asset, never live text
- Must render English, Bangla and Banglish well (check Bangla glyph fallback, e.g. Anek Bangla)
- Every screen needs empty, loading and error states
- Mobile-first: most users are on Android over mobile data, so keep bundles small, lazy-load routes and avoid heavy assets
- Avoid generic AI-slop design. Work like a professional product designer: intentional layout, real hierarchy, no stock gradients-everywhere look.
- Interactive 3D elements only on the landing hero and the login/signup page, built so they never hurt the data budget:
  - lazy-load the 3D code (dynamic import) so it's never in the main app bundle, and keep it light (e.g. a small react-three-fiber/three.js scene or a hand-built CSS/canvas effect, under ~150 KB gzipped)
  - show a static fallback first, then swap in 3D once idle; skip 3D entirely on `prefers-reduced-motion`, Save-Data, or low-end devices (`navigator.hardwareConcurrency <= 4` or `deviceMemory <= 2`)
  - pause rendering when the tab is hidden or the element is off-screen
  - no 3D inside the app itself (dashboard, classroom screens)

## How to deliver a feature
In this order: SQL migration + RLS policies → Edge Functions (if any) → TanStack Query hooks → UI components → edge cases. Then test the RLS with at least an admin, a member and an outsider.

## Code conventions
- Typed everything; generate DB types with `supabase gen types typescript`
- Small components, no dead code, no `any`
- Migrations live in `supabase/migrations/`, one per change, never edit an applied migration
- Every migration that adds an RPC (a function clients call) must explicitly `grant execute on function … to authenticated`. Never rely on default privileges.
- Query keys are centralised in `src/lib/queryKeys.ts`
- Feature folders: `src/features/<feature>/{api,components,hooks}`
- Commit in small, working steps with clear messages

## Environments
- **Production:** the `release` branch, deployed by Cloudflare Pages to https://inferoom.pages.dev.
- **Staging:** the `main` branch, deployed as a preview to https://main.inferoom.pages.dev.
- **One shared Supabase database.** Staging and production use the same project, so a migration goes live for the released app the moment it is pushed. Migrations must stay backward-compatible with the app currently on `release`:
  - only add tables, columns, functions and policies
  - renames and drops take two steps: first release the code that stops using the old thing, then drop it in a later migration
  - flag any migration that would break the live app (a dropped or renamed column, a tightened constraint, a changed RPC signature or return shape, a stricter RLS policy) before writing it
- Test data on staging is real data in that shared database. Use the test classroom (`npm run seed:test`), not real classrooms.

## Git workflow
- **Branches:**
  - `main`: the integration branch and staging. It must always build and pass lint. Never commit directly to it.
  - `release`: production only. It only ever moves by fast-forward to `main`. Never commit directly to it.
  - Work branches start from `main`: `feat/<name>`, `fix/<name>`, `chore/<name>`, `db/<name>` (migration-only changes).
- **Flow:**
  - One feature, fix or migration per branch. Keep branches short-lived and rebase on `main` before merging.
  - Merge into `main` with a squash merge after `npm run build` and lint pass. Delete the branch after merging.
  - I check the change on staging (https://main.inferoom.pages.dev).
  - Release: when I say "release", pull `main` and run `npm run format:check`, `npm run typecheck`, `npm run lint`, `npm run check:colors` and `npm run build` (which also checks the bundle budgets). If all pass: `git checkout release && git merge --ff-only main && git push && git checkout main`. If the fast-forward fails, stop and tell me.
  - Hotfixes go through `main` like everything else: `fix/<name>` → `main` → staging → release.
- **Commit messages** use Conventional Commits: `feat:`, `fix:`, `chore:`, `db:`, `refactor:`, `docs:`, `style:`, `test:`
- **Migrations:** a migration is pushed to the remote database only from a branch I've approved. Before a release, confirm that every migration on `main` has been pushed.
- **Never** force-push `main` or `release`. Never push to `release` other than through the release steps above, and never delete a remote branch without asking me first.