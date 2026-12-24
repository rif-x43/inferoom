<div align="center">

<a href="https://inferoom.pages.dev">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="src/assets/brand/lockup.svg">
    <source media="(prefers-color-scheme: light)" srcset="src/assets/brand/lockup-dark.svg">
    <img src="src/assets/brand/lockup.svg" alt="Inferoom" width="300">
  </picture>
</a>

### Your whole class, in one place.

The free classroom organiser for university batches: routine, calendar, exams,<br>
deadlines and announcements, built for phones on mobile data.

<br>

<a href="https://inferoom.pages.dev"><img src="https://img.shields.io/badge/Open_the_app-inferoom.pages.dev-6366F1?style=for-the-badge&labelColor=0F0F26" alt="Open the app"></a>

<br><br>

<img src="https://img.shields.io/badge/React-19-7C7CF8?style=flat-square&logo=react&logoColor=white&labelColor=0F0F26" alt="React 19">
<img src="https://img.shields.io/badge/TypeScript-strict-7C7CF8?style=flat-square&logo=typescript&logoColor=white&labelColor=0F0F26" alt="TypeScript strict">
<img src="https://img.shields.io/badge/Vite-8-7C7CF8?style=flat-square&logo=vite&logoColor=white&labelColor=0F0F26" alt="Vite 8">
<img src="https://img.shields.io/badge/Tailwind-4-7C7CF8?style=flat-square&logo=tailwindcss&logoColor=white&labelColor=0F0F26" alt="Tailwind CSS 4">
<img src="https://img.shields.io/badge/Supabase-Postgres_+_RLS-7C7CF8?style=flat-square&logo=supabase&logoColor=white&labelColor=0F0F26" alt="Supabase">
<img src="https://img.shields.io/badge/Cloudflare-Pages-7C7CF8?style=flat-square&logo=cloudflarepages&logoColor=white&labelColor=0F0F26" alt="Cloudflare Pages">
<img src="https://img.shields.io/badge/PWA-installable-7C7CF8?style=flat-square&logo=pwa&logoColor=white&labelColor=0F0F26" alt="Installable PWA">

<br>

[Features](#features) · [Built light](#built-light) · [Security](#security-model) · [Architecture](#architecture) · [Design notes](docs/architecture.md) · [Run it](#run-it-locally) · [Roadmap](#roadmap)

<br>

<img src="docs/readme/showcase.svg" alt="Inferoom's classroom dashboard in a browser window, with the calendar open on a phone beside it" width="100%">

</div>

<br>

## Why Inferoom

A batch's day runs through a Messenger group. The routine is a photo pinned months ago, a room change is message 214 of the morning, and the quiz date is in a reply nobody can find. Class representatives repeat themselves, and someone still walks to the wrong room.

Inferoom gives every classroom one place for all of it. The routine knows your lab group, the calendar holds every class, exam and deadline, and when a CR marks a class cancelled or moved, everyone sees it on their own schedule. It is free, opens like an app, and stays light enough for a phone on a slow data plan.

> In daily use by **AUST CSE, batch Inference 54**, and built to grow to departments and institutions.

<br>

## Features

<table>
  <tr>
    <td width="50%" valign="top">
      <img src="docs/readme/screens/dashboard.jpg" alt="Classroom dashboard: the next class with its room, today's classes, upcoming exams and deadlines">
      <h3>Today, at a glance</h3>
      The class happening now or next, with its room in big type. Today's classes, exams in the next two weeks with countdowns, and deadlines due this week.
    </td>
    <td width="50%" valign="top">
      <img src="docs/readme/screens/calendar-dark.jpg" alt="Month calendar with coloured dots and the selected day's quizzes and deadline">
      <h3>One calendar for everything</h3>
      Classes, exams, deadlines, events and holidays on one month grid. Each day sums itself up ("4 quizzes, 1 online, 1 deadline"), and every item is labelled with its section or lab group.
    </td>
  </tr>
  <tr>
    <td width="50%" valign="top">
      <img src="docs/readme/screens/routine-week.jpg" alt="Weekly routine grid coloured by lab group">
      <h3>A routine that knows your group</h3>
      Daily and weekly views per section and lab group, coloured so groups never blur together. Alternate-week classes, semester dates and period markers are built in.
      <h3>Changes in one tap</h3>
      A CR taps a class and marks it <b>cancelled</b>, <b>moved to a new room</b> or <b>running late</b>. The change shows on everyone's routine, calendar and dashboard.
    </td>
    <td width="50%" valign="top">
      <h3>Announcements</h3>
      Pinned and normal posts with categories (general, class, exam, urgent) and an audience: the whole class or one section.
      <h3>Exams and deadlines</h3>
      Any exam, from a CT or quiz to a mid, final or lab, with syllabus notes. Pick the course and set the exam to its class period in one tap; deadlines carry a due time.
      <h3>Join in seconds</h3>
      An invite link, QR code or short code. Links unfurl with a proper preview in Messenger and WhatsApp, and existing members are welcomed back instead of joining twice.
    </td>
  </tr>
</table>

<div align="center">
  <table>
    <tr>
      <td align="center"><img src="docs/readme/screens/phone-today.png" alt="Dashboard on a phone" width="240"><br><sub>Today</sub></td>
      <td align="center"><img src="docs/readme/screens/phone-calendar.png" alt="Calendar on a phone" width="240"><br><sub>Calendar</sub></td>
      <td align="center"><img src="docs/readme/screens/phone-routine.png" alt="Day routine on a phone" width="240"><br><sub>Routine</sub></td>
    </tr>
  </table>
  <sub>Phone first: bottom navigation, safe areas, 44&nbsp;px touch targets and a Back button that behaves in the installed app.</sub>
</div>

<br>

**And the details:** <kbd>Ctrl</kbd> <kbd>K</kbd> search-and-jump palette · dark, light and system themes · English, Bangla and Banglish typography · profile photos with an in-app cropper · classroom pictures and patterns · account deletion that cleans up after itself.

<br>

<table>
  <tr>
    <td width="50%"><img src="docs/readme/screens/calendar-dark.jpg" alt="Calendar in the dark theme"></td>
    <td width="50%"><img src="docs/readme/screens/calendar-light.jpg" alt="Calendar in the light theme"></td>
  </tr>
  <tr>
    <td align="center"><sub>Dark first</sub></td>
    <td align="center"><sub>Light when you want it</sub></td>
  </tr>
</table>

<br>

## Built light

Most users are on Android over mobile data, so weight is a feature. Every route loads lazily, the query cache is saved on the device so coming back to a screen costs nothing, and the build **fails** if a budget is exceeded:

| Budget (gzipped)                      | Limit  | Today    |
| ------------------------------------- | ------ | -------- |
| First screen, everything loaded first | 260 kB | 228.5 kB |
| App entry chunk                       | 45 kB  | 27.8 kB  |
| All CSS                               | 20 kB  | 17.6 kB  |
| Any lazy chunk                        | 25 kB  | 13.0 kB  |

Colours are checked too: `npm run check:colors` verifies AA contrast for every text token on every surface, in both themes, and keeps status colours distinct under protanopia and deuteranopia.

<br>

## Security model

Permissions live in Postgres. Every table has row-level security, and the interface only hides what the database would refuse anyway. The browser holds nothing but the public anon key; anything privileged runs in a Supabase Edge Function.

|                                          | Member | Moderator | Admin | Creator |
| ---------------------------------------- | :----: | :-------: | :---: | :-----: |
| Read the routine, calendar and posts     |   ✓    |     ✓     |   ✓   |    ✓    |
| Choose their own section or lab group    |   ✓    |     ✓     |   ✓   |    ✓    |
| Post changes, exams, deadlines, events   |        |     ✓     |   ✓   |    ✓    |
| Post and pin announcements               |        |     ✓     |   ✓   |    ✓    |
| Manage the routine, courses and sections |        |     ✓     |   ✓   |    ✓    |
| Edit settings, invites and members       |        |           |   ✓   |    ✓    |
| Promote and demote moderators            |        |           |   ✓   |    ✓    |
| Make or unmake admins                    |        |           |       |    ✓    |
| Delete the classroom                     |        |           |       |    ✓    |

Each classroom has exactly one creator. When they leave, the role passes to the earliest admin, then moderator, then member, so a classroom is never left without someone in charge.

Every policy is tested. The SQL suites in [`supabase/tests/`](supabase/tests) run as an admin, a moderator, a member and an outsider, then roll back, and another suite checks that only the intended functions can be called.

<br>

## Architecture

There is no application server. A static app on Cloudflare's edge talks straight to Postgres, and the database is the backend: its row-level security, constraints, triggers and functions do the work an API would.

```mermaid
flowchart TB
  subgraph Device["📱 Phone or laptop"]
    direction TB
    UI["React app<br/>lazy routes"]
    QC[("Query cache<br/>saved on device")]
    SW["Service worker<br/>precached shell"]
    UI <--> QC
    SW -.serves.-> UI
  end

  subgraph Edge["☁️ Cloudflare Pages"]
    direction TB
    Static["Static build"]
    Join["Pages Function<br/>invite previews"]
  end

  subgraph Supabase["🟢 Supabase"]
    direction TB
    Auth["Auth<br/>Google · email code"]
    API["PostgREST + RPC"]
    PG[("Postgres<br/>RLS on every table")]
    EF["Edge Function<br/>delete-account"]
    API --> PG
    EF -->|service role| Auth
  end

  UI -->|anon key + user JWT| API
  UI --> Auth
  UI --> EF
  Static --> SW
  Join -->|preview_invite| API

  classDef brand fill:#1E1B4B,stroke:#6366F1,color:#FFFFFF
  classDef store fill:#312E81,stroke:#A5A5FA,color:#FFFFFF
  class UI,SW,Static,Join,Auth,API,EF brand
  class QC,PG store
```

### Inside the design

The full write-up, with diagrams, lives in **[docs/architecture.md](docs/architecture.md)**:

| Chapter                                                                                 | The idea                                                                           |
| --------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------- |
| [The data model](docs/architecture.md#the-data-model)                                   | The routine is a rule, not a list: one weekly slot, one exception per changed date |
| [From a timetable to a calendar](docs/architecture.md#from-a-timetable-to-a-calendar)   | Postgres derives every occurrence in one function that runs under the caller's RLS |
| [Anatomy of a change](docs/architecture.md#anatomy-of-a-change)                         | A CR's tap, checked by policy, constraint and trigger before anyone sees it        |
| [Trust lives in Postgres](docs/architecture.md#trust-lives-in-postgres)                 | Role succession and the invariants the database enforces whatever the client sends |
| [One link, two audiences](docs/architecture.md#one-link-two-audiences)                  | The same URL feeds a chat-app crawler a preview and a person the app               |
| [Opening on a bad connection](docs/architecture.md#opening-the-app-on-a-bad-connection) | Shell from disk, data from the phone, the network only when something is stale     |
| [Time is local to the classroom](docs/architecture.md#time-is-local-to-the-classroom)   | Wall-clock minutes in the classroom's zone, never the phone's                      |
| [Decisions and trade-offs](docs/architecture.md#decisions-and-trade-offs)               | What each choice bought, and what it cost                                          |

| Layer   | What it uses                                                                                    |
| ------- | ----------------------------------------------------------------------------------------------- |
| App     | React 19, TypeScript (strict), Vite 8, React Router 8 (data router, lazy routes)                |
| Data    | TanStack Query 5 with a persisted cache, typed Supabase client, generated database types        |
| UI      | Tailwind CSS 4, Radix primitives (shadcn/ui), Motion for subtle transitions, Lucide icons       |
| Backend | Supabase Auth (Google and email codes, no passwords), Postgres with RLS, Edge Functions         |
| Hosting | Cloudflare Pages with SPA routing and a Pages Function that serves invite-link previews         |
| Quality | Type-aware ESLint with design-scale rules, Prettier, size budgets, colour checks, SQL RLS tests |

<details>
<summary><b>Project layout</b></summary>

```text
src/
├─ app/            router, root layout, PWA update prompt, installed-app history
├─ features/       one folder per feature, each with api/, components/, hooks/
│  ├─ calendar/    month grid, agenda, events, exams and deadlines
│  ├─ routine/     day and week views, courses, sections, CR changes
│  ├─ announcements/
│  ├─ dashboard/   the "today" view
│  ├─ invites/     join links, QR codes, welcome back
│  └─ …            auth, classrooms, members, onboarding, profile, legal
├─ components/     shared UI and shadcn/ui primitives
├─ layouts/        sidebar, phone top bar and bottom navigation
└─ lib/            Supabase client, query keys, time zones, roles, theme
functions/join/    Cloudflare Pages Function for invite previews
supabase/
├─ migrations/     one file per change, never edited after it ships
├─ functions/      Edge Functions (account deletion)
└─ tests/          RLS and privilege test suites
```

</details>

<br>

## Run it locally

You need Node 20+ and a Supabase project. No Docker or local database is required.

```bash
git clone https://github.com/rif-x43/inferoom.git
cd inferoom
npm install
cp .env.example .env.local   # add your Supabase URL and anon key
npm run dev                  # http://localhost:5173
```

| Variable                 | Where it comes from                                  |
| ------------------------ | ---------------------------------------------------- |
| `VITE_SUPABASE_URL`      | Supabase → Project Settings → API → Project URL      |
| `VITE_SUPABASE_ANON_KEY` | Supabase → Project Settings → API → `anon` key       |
| `VITE_SITE_URL`          | Optional locally. The deployed origin, for OG images |

Then link the project and push the migrations with the Supabase CLI. The full walkthrough covers the database, Google sign-in, RLS tests and deployment: **[docs/development.md](docs/development.md)**.

| Script                 | What it does                                         |
| ---------------------- | ---------------------------------------------------- |
| `npm run dev`          | Dev server on port 5173                              |
| `npm run build`        | Type-check, build, then enforce the size budgets     |
| `npm run lint`         | ESLint, type-aware, with the design-scale rules      |
| `npm run check:colors` | Contrast and colour-blindness checks on theme tokens |
| `npm run db:types`     | Regenerate the database types from Supabase          |

<br>

## Roadmap

- [x] Calendar with classes, exams, deadlines, events and holidays
- [x] Daily and weekly routine per section and lab group, with one-tap CR changes
- [x] Announcements with pinning, categories and section audiences
- [x] Today dashboard, invites (link, QR, code) and link previews
- [x] Four roles enforced by RLS, installable PWA, dark and light themes
- [ ] Seen tracking on announcements, with nudges for those who haven't
- [ ] Polls with live results and anonymous voting
- [ ] Chat threads and a resource channel for Drive links
- [ ] Forms with CSV export
- [ ] Web push notifications, then an Android app with Capacitor
- [ ] Later: syllabus tracker, time finder, anonymous questions, attendance tracker

<br>

## Contributing

Issues and ideas are welcome. For code: branch from `main` (`feat/…`, `fix/…`, `db/…`), write [Conventional Commits](https://www.conventionalcommits.org), and make sure `npm run build` and `npm run lint` pass. A change to the database ships as a new migration with its RLS policies and a test that covers an admin, a member and an outsider.

<br>

<div align="center">

<img src="docs/readme/hero.svg" alt="The Inferoom icon inside three tilted orbits" width="100%">

<sub>Built by <b>Arena Labs</b> for AUST CSE, Inference 54 · Free to use, free to run</sub>

</div>
