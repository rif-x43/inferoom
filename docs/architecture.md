<div align="center">

# The design of Inferoom

<sub>How a free app on free tiers stays fast on a slow phone, keeps every permission in the database, and turns a weekly timetable into a living calendar.</sub>

<br>

<img src="readme/architecture.svg" alt="Architecture stack: React PWA, Cloudflare Pages, Supabase, Postgres with RLS" width="100%">

</div>

<br>

**Contents**

1. [Four constraints](#four-constraints)
2. [The system at a glance](#the-system-at-a-glance)
3. [The data model](#the-data-model)
4. [From a timetable to a calendar](#from-a-timetable-to-a-calendar)
5. [Anatomy of a change](#anatomy-of-a-change)
6. [Trust lives in Postgres](#trust-lives-in-postgres)
7. [One link, two audiences](#one-link-two-audiences)
8. [Opening the app on a bad connection](#opening-the-app-on-a-bad-connection)
9. [Time is local to the classroom](#time-is-local-to-the-classroom)
10. [Decisions and trade-offs](#decisions-and-trade-offs)

Back to the [README](../README.md) · How to run it: [development.md](development.md)

<br>

## Four constraints

Every design choice below comes from four constraints, and they pull against each other:

| Constraint                      | What it rules out                                                                  |
| ------------------------------- | ---------------------------------------------------------------------------------- |
| **Free to run**                 | Paid APIs, always-on servers, anything that grows a bill with users                |
| **Trust nobody's client**       | Permission checks in React; secrets in the bundle                                  |
| **Phones on mobile data**       | Heavy bundles, chatty polling, refetching what the phone already has               |
| **One codebase, later Android** | Server-rendered pages, browser-only assumptions that a Capacitor shell would break |

The result is a static single-page app on Cloudflare's edge, talking straight to Postgres through Supabase, with the database itself acting as the backend: its row-level security policies, constraints, triggers and a handful of functions do the work an API server would.

<br>

## The system at a glance

```mermaid
flowchart TB
  subgraph Device["📱 Phone or laptop"]
    direction TB
    UI["React 19 app<br/>lazy routes"]
    QC[("Query cache<br/>saved on device, 7 days")]
    SW["Service worker<br/>precached shell"]
    UI <--> QC
    SW -.serves.-> UI
  end

  subgraph Edge["☁️ Cloudflare Pages"]
    direction TB
    Static["Static build<br/>SPA fallback"]
    Join["Pages Function<br/>/join/:code previews"]
  end

  subgraph Supabase["🟢 Supabase"]
    direction TB
    Auth["Auth<br/>Google · email code"]
    API["PostgREST + RPC"]
    PG[("Postgres<br/>RLS on every table")]
    EF["Edge Function<br/>delete-account"]
    ST["Storage<br/>avatars"]
    RT["Realtime Broadcast<br/>calendar:&lt;id&gt; topic"]
    API --> PG
    PG -. trigger .-> RT
    EF -->|service role| Auth
  end

  UI -->|HTTPS, anon key + user JWT| API
  UI --> Auth
  UI --> ST
  UI --> EF
  Static --> SW
  Join -->|preview_invite, anon| API

  classDef brand fill:#1E1B4B,stroke:#6366F1,color:#FFFFFF
  classDef store fill:#312E81,stroke:#A5A5FA,color:#FFFFFF
  class UI,SW,Static,Join,Auth,API,EF,ST,RT brand
  class QC,PG store
```

There is no application server. The browser holds only the public anon key and the signed-in user's token, and every query it sends is filtered by Postgres policies. The one operation that needs the service role, deleting an auth user, runs in an Edge Function, and the database still decides whether it is allowed.

<br>

## The data model

```mermaid
erDiagram
  INSTITUTIONS ||--o{ DEPARTMENTS : has
  INSTITUTIONS |o--o{ CLASSROOMS : "may own"
  DEPARTMENTS |o--o{ CLASSROOMS : "may own"
  PROFILES ||--o| PROFILE_PRIVATE : "student ID"
  PROFILES ||--o{ CLASSROOM_MEMBERS : joins
  CLASSROOMS ||--o{ CLASSROOM_MEMBERS : "creator · admin · moderator · member"
  CLASSROOMS ||--o{ CLASSROOM_INVITES : "8-char codes"
  CLASSROOMS ||--o{ COURSES : teaches
  CLASSROOMS ||--o{ SECTIONS : "A, B"
  SECTIONS |o--o{ SECTIONS : "lab groups A1, A2"
  SECTIONS |o--o{ CLASSROOM_MEMBERS : "my section"
  COURSES ||--o{ ROUTINE_SLOTS : "weekly class"
  SECTIONS |o--o{ ROUTINE_SLOTS : "for"
  ROUTINE_SLOTS ||--o{ ROUTINE_EXCEPTIONS : "one date changed"
  CLASSROOMS ||--o{ CALENDAR_EVENTS : "exams · deadlines · events · holidays"
  COURSES |o--o{ CALENDAR_EVENTS : about
  CLASSROOMS ||--o{ ANNOUNCEMENTS : posts
  SECTIONS |o--o{ ANNOUNCEMENTS : "audience"

  ROUTINE_SLOTS {
    time start_time
    time end_time
    date effective_from
    date effective_to
    int repeat_weeks "1 = weekly, 2 = alternate"
  }
  ROUTINE_EXCEPTIONS {
    date date
    enum kind "cancelled · room_changed · late · rescheduled"
  }
  CALENDAR_EVENTS {
    enum kind
    timestamptz starts_at
    timestamptz ends_at
    bool all_day
  }
```

Three ideas carry most of the weight:

- **The routine is a rule, not a list.** A class is stored once, as a weekly slot with a date range (and an every-other-week cycle when needed). A single date's change is an _exception_ attached to that slot. The calendar never stores the hundreds of class occurrences in a semester; it derives them.
- **Everything stays inside its classroom.** Child tables reference their parents with composite keys, `(classroom_id, course_id)` and `(classroom_id, section_id)`, so a slot in one classroom can never point at a course or section in another, even through a bug or a forged request.
- **Shaped for growth.** Classrooms carry nullable `institution_id` and `department_id`, so the department-wide rollout needs no rewrite, only new screens.

<br>

## From a timetable to a calendar

The month grid, the day agenda, the dashboard and the routine all read the same shape: an _occurrence_. Postgres builds them in one function, and the client only arranges them.

```mermaid
flowchart TB
  subgraph DB["Postgres · security invoker, so RLS applies inside"]
    S["routine_slots<br/>weekly rules"] --> R
    X["routine_exceptions<br/>one date changed"] --> R
    H["holidays"] --> R
    E["calendar_events<br/>exams · deadlines · events"] --> R
    R["calendar_range(classrooms, from, to, sections)<br/>expand rules over the dates · apply changes and holidays<br/>→ one row shape: key, local date, minutes, status"]
  end

  R -->|JSON over HTTPS| C1

  subgraph Client["Client · src/features/calendar/model.ts"]
    C1["expandAllDay → attachExamsToClasses<br/>multi-day items on each day · exams inside their class period"] --> C2["labelBySection → matchesFilter<br/>A1 and A2 copies merge into A · exams, deadlines or changes"]
    C2 --> V1["Month grid dots"]
    C2 --> V2["Day agenda"]
    C2 --> V3["4 quizzes, 1 online, 1 deadline"]
  end

  classDef brand fill:#1E1B4B,stroke:#6366F1,color:#FFFFFF
  class S,X,H,E,R,C1,C2,V1,V2,V3 brand
```

Because the function runs as the caller (`security invoker`), row-level security applies inside it: a member asking for another classroom's range simply gets nothing. Every occurrence has a stable key such as `<slot>:<date>`, so a change to one date updates exactly one row on screen, and a moved class shows both where it was and where it went.

<br>

## Anatomy of a change

What happens when a class representative marks today's class cancelled:

```mermaid
sequenceDiagram
  autonumber
  actor CR as Class rep (moderator)
  participant App as App (TanStack Query)
  participant PG as Postgres
  participant RT as Realtime Broadcast
  actor M as Classmates

  CR->>App: Tap the class, choose "Cancelled"
  App->>PG: insert routine_exceptions (slot, date, kind)
  Note over PG: RLS: has_role(classroom, admin or moderator)<br/>CHECK: a cancellation carries no room, time or delay<br/>Trigger: the slot really runs on that date
  PG-->>App: row
  PG-)RT: notify_calendar_change → "changed" on calendar:<classroom>
  App->>App: invalidate calendar queries (routine, dashboard, calendar share them)
  App->>PG: calendar_range(...) refetch
  PG-->>App: the occurrence, now status = cancelled
  M->>PG: open the app (or refresh)
  PG-->>M: their own range, filtered by RLS, struck through
```

The broadcast carries no row data, only "something changed in this classroom", so it can never leak what RLS hides, and it costs a few bytes. The database side is live; the client listener that will refetch open calendars on that signal is on the roadmap.

<br>

## Trust lives in Postgres

The interface hides buttons; the database refuses requests. Every table has RLS, every function a client may call has an explicit `grant execute … to authenticated`, and a test checks that nothing else is callable.

```mermaid
stateDiagram-v2
  [*] --> Member: join with a code
  Member --> Moderator: an admin promotes
  Moderator --> Member: an admin demotes
  Moderator --> Admin: the creator promotes
  Admin --> Moderator: the creator demotes, or steps down
  Admin --> Creator: creator leaves · earliest admin
  Moderator --> Creator: no admins · earliest moderator
  Member --> Creator: nobody else · earliest member
  Creator --> [*]: deletes the classroom
```

Invariants the database enforces, whatever the client sends:

| Invariant                                           | Enforced by                                    |
| --------------------------------------------------- | ---------------------------------------------- |
| Exactly one creator per classroom, never removable  | `guard_creator_leave`, `pass_on_creator`       |
| A classroom is never left without someone in charge | succession on leave and on account deletion    |
| Lab groups nest one level deep (A1 under A)         | `check_section_depth`                          |
| Rows never cross classrooms                         | composite foreign keys on `classroom_id`       |
| An exception matches its kind                       | `CHECK` per kind (room only for room changes…) |
| A class can only change on a day it runs            | `check_routine_exception_date`                 |
| Time zones are real IANA names                      | `is_valid_timezone`                            |
| Student IDs are seen only by moderators and up      | `profile_private` + `moderates_member`         |
| Only platform admins see app-wide stats             | `platform_admins` + `require_platform_admin`   |

One role sits outside classrooms: **platform admins**, listed in `platform_admins` and added only from the Supabase dashboard. They can open `/admin`, which shows totals across every classroom (users, activity, free-tier usage, the biggest classrooms) from three read-only RPCs. They get no access to any classroom's content.

The policies are tested, not trusted: the SQL suites in [`supabase/tests/`](../supabase/tests) act as an admin, a moderator, a member and an outsider inside a transaction, assert what each can read and write, and roll back.

<br>

## One link, two audiences

An invite link is opened by two very different clients: a Messenger or WhatsApp crawler that runs no JavaScript, and a person.

```mermaid
sequenceDiagram
  participant Bot as Link crawler
  participant Person
  participant CF as Pages Function /join/:code
  participant Cache as Edge cache (5 min)
  participant SB as Supabase

  Bot->>CF: GET /join/K7Q2M9XD
  CF->>Cache: preview for this code?
  alt cached
    Cache-->>CF: name, member count
  else miss
    CF->>SB: preview_invite(code) as anon · 1.5 s timeout
    SB-->>CF: name, member count
    CF->>Cache: store
  end
  CF-->>Bot: index.html with og:title "Join Inference 54 on Inferoom"

  Person->>CF: GET /join/K7Q2M9XD
  CF-->>Person: the same HTML, the app boots
  Person->>SB: invite_membership(code)
  alt already a member
    SB-->>Person: classroom id → "You're already in"
  else not yet
    Person->>SB: join_classroom(code)
  end
```

Codes are eight characters from an alphabet without look-alikes (no I, O, 0 or 1), so they survive being read aloud in a classroom. Any failure in the function falls back to the default tags; the page always loads.

<br>

## Opening the app on a bad connection

```mermaid
flowchart TB
  A["Tap the icon"] --> B{"Service worker<br/>has the shell?"}
  B -- yes --> C["Shell from disk<br/>no network"]
  B -- no --> N["Download the shell<br/>228 kB gzipped"]
  N --> C
  C --> D{"Saved query cache<br/>on this phone?"}
  D -- yes --> E["Render today at once<br/>from the phone"]
  D -- no --> F["Skeletons"]
  E --> G{"Data older<br/>than 60 s?"}
  F --> H["Fetch"]
  G -- yes --> H
  G -- no --> I["Done · zero requests"]
  H --> J{"Network error?"}
  J -- yes --> K["Retry up to 3 times<br/>offline icon"]
  J -- "no (RLS, validation)" --> L["Show the error<br/>no pointless retries"]

  classDef brand fill:#1E1B4B,stroke:#6366F1,color:#FFFFFF
  class A,B,C,D,E,F,G,H,I,J,K,L,N brand
```

Going offline never leaves a page empty. While the app is open, `saveForOffline` keeps every page of each classroom on the device: this month's and next month's calendar for all sections, routine, announcements, members and courses. Ranges and filters that were never opened are cut from that copy (`savedRows`). Unopened pages can be up to 30 minutes old in the classroom in use, 3 hours in the others and a day for members and next month, which keeps the download small. A refresh that fails offline never replaces saved data.

The saved cache has its own version (`SAVED_SHAPE` in `queryClient.ts`): raise it in any change that alters the shape of a query's data. It is not tied to the build, because a new version can take over while the phone is offline. When a deploy replaces a lazy chunk while a tab is open, the app moves the service worker to the newest version and reloads once, never in a loop.

<br>

## Time is local to the classroom

A routine says "8:00 AM, Sunday" in the classroom's own time zone, wherever the student's phone thinks it is. So routine times are stored as wall-clock `time` values and handled as **minutes since midnight**, and they are never converted through the device's zone. Only real instants (an exam's start, a post's timestamp) are `timestamptz`, and `zonedToIso` turns a local date and minute into one with daylight-saving offsets resolved. "Today" on the dashboard is the classroom's today (`zonedToday`), not the phone's.

<br>

## Decisions and trade-offs

| Decision                                    | Why                                                     | Trade-off accepted                                           |
| ------------------------------------------- | ------------------------------------------------------- | ------------------------------------------------------------ |
| Postgres as the backend (RLS, RPCs)         | One place to enforce rules; free tier; no server to run | Logic in SQL needs SQL tests, which we write                 |
| Derive occurrences instead of storing them  | A semester is a few dozen rows; a change is one row     | A set-returning function to maintain carefully               |
| Persist the query cache on the device       | Reopening costs no data; works offline for a weekend    | Query results must stay plain JSON (no Map, Set or Date)     |
| `refetchOnWindowFocus: false`, 60 s stale   | Switching apps on Android shouldn't spend data          | Updates arrive on refresh until the broadcast listener lands |
| Broadcast a "changed" ping, not rows        | Never bypasses RLS; covers deletes; a few bytes         | A refetch after each signal                                  |
| Size budgets that fail the build            | Weight creeps in one dependency at a time               | Some libraries are simply not allowed                        |
| Static SPA + one edge function for previews | Free, global, cacheable; still unfurls in chat apps     | Crawler-only HTML injection to maintain                      |
| No passwords (Google or email code)         | Nothing to leak or reset; students already have both    | Depends on email delivery for code sign-in                   |
| Brand assets as SVG components              | Crisp at every size, themable ink, tiny                 | The wordmark is never live text                              |

<br>

<div align="center">
<sub>Built by <b>Arena Labs</b> · Questions about a decision? Open an issue.</sub>
</div>
