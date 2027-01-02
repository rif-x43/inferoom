# Inferoom design system

Each screen should answer "what does a student need to know right now?" in under 3 seconds, on a phone, over mobile data. The system is kept small so every screen looks the same without anyone having to think about it.

Tokens live in [`src/styles/index.css`](../src/styles/index.css). The living reference is the dev-only page at `/dev/system`, which shows every token and component in both themes. Change the CSS, this file and that page together.

## Principles

- **One accent.** Indigo marks what matters now: the current class, the selected item, the primary action. Everything else is neutral.
- **Two channels that never mix.** A course is a hue: a 3 px rule or a 6 px dot, next to its code. A status is a word, with at most three colours. No course hue comes near a status colour.
- **Colour is a marker, not a fill.** No filled blocks of colour behind text.
- **Calm over clever.** No gradients in the app, no decoration, no bounce. The 3D and gradient brand moments stay on landing and login. The exceptions are the dashboard's class card, the small cards under it (see Class card and Dashboard) and the glass navigation (see Sidebar).
- **Few words.** Short titles, no explaining sentences unless someone would be stuck without them.
- **No hidden meaning.** Text wraps instead of truncating when the cut-off part would carry information (a course code, a room, a time).
- **Both themes are first-class.** System is the default. Every component is checked in light and dark.

## Type

Plus Jakarta Sans, with Noto Sans Bengali for Bangla glyphs. Tabular figures are on globally, so times line up.

| Token       | Size / line | Use                                   |
| ----------- | ----------- | ------------------------------------- |
| `text-3xl`  | 32 / 40     | Big numbers only (countdown, Now)     |
| `text-2xl`  | 24 / 32     | Page title (one per page)             |
| `text-xl`   | 20 / 28     | Sheet and dialog titles, empty states |
| `text-base` | 16 / 24     | Body, list row titles                 |
| `text-sm`   | 14 / 20     | Meta, section headers, controls       |
| `text-xs`   | 12 / 16     | Axis labels, badges, fine print       |

Two weights: `font-normal` (400) and `font-semibold` (600). Other sizes and weights don't exist in the theme, and the `design/scale` lint rule rejects them.

## Colour

Semantic tokens; the components never use raw hex. Values are OKLCH so lightness and chroma are explicit.

**Neutrals** sit on the brand hue (275) at very low chroma: navy in dark, cool grey in light, never purple or greenish. Hairlines and state layers are the foreground at low alpha, so they work on any surface.

| Token                      | Light                    | Dark                     | Use                                                      |
| -------------------------- | ------------------------ | ------------------------ | -------------------------------------------------------- |
| `background`               | `oklch(0.975 0.005 275)` | `oklch(0.145 0.025 275)` | Page                                                     |
| `card`                     | white                    | `oklch(0.18 0.025 275)`  | Raised surface, inputs                                   |
| `popover`                  | white                    | `oklch(0.215 0.028 275)` | Menus, sheets, dialogs                                   |
| `muted`                    | `oklch(0.945 0.008 275)` | `oklch(0.235 0.025 275)` | Skeletons, secondary buttons                             |
| `hover` / `pressed`        | foreground 5% / 10%      | foreground 6% / 11%      | Interactive states                                       |
| `selected`                 | accent 13%               | accent 17%               | Selected segment, active nav. Always stronger than hover |
| `border` / `border-strong` | foreground 10% / 20%     | foreground 9% / 18%      | Hairlines / inputs                                       |
| `foreground`               | `oklch(0.23 0.03 275)`   | `oklch(0.96 0.008 275)`  | Primary text                                             |
| `muted-foreground`         | `oklch(0.44 0.03 275)`   | `oklch(0.79 0.025 275)`  | Secondary text                                           |
| `faint`                    | `oklch(0.5 0.025 275)`   | `oklch(0.7 0.025 275)`   | Tertiary text: counts, axis labels                       |
| `accent`                   | `#4f46e5`                | `#8b8bfa`                | Accent text, markers, now line, focus, exams             |
| `primary`                  | `#4f46e5`                | `#5558e3`                | Filled buttons (white text)                              |
| `destructive`              | `#c0262d`                | `#f87171`                | Cancelled, delete, errors                                |

**Tints:** `tint-today` is the accent at 8%; `tint-holiday` is the foreground at 7% (neutral, never green).

### Status

A word first. Three colours at most:

| Status                           | Treatment                                                                                                           |
| -------------------------------- | ------------------------------------------------------------------------------------------------------------------- |
| Cancelled                        | `status-cancelled` (destructive red) word, title struck through                                                     |
| Changed: room, time, late, moved | One amber. `status-changed` for dots and rules, `status-changed-text` for the word (darker in light so it meets AA) |
| Exam                             | `status-exam` (the accent): "CT2 · CSE2203"                                                                         |
| Deadline                         | No colour: "**Due** · Assignment 3" in the foreground                                                               |
| Holiday                          | No colour: whole cell in `tint-holiday` plus the word                                                               |

### Course palette

Eight cool hues, the same in both themes, at one lightness and chroma per theme: light `L 0.55, C 0.09`, dark `L 0.78, C 0.10`. Light chroma stops at 0.09 because teal and cyan fall outside sRGB above it at that lightness.

| Name | green | teal | cyan | blue | indigo | violet | plum | pink |
| ---- | ----- | ---- | ---- | ---- | ------ | ------ | ---- | ---- |
| Hue  | 170   | 195  | 220  | 245  | 270    | 300    | 325  | 350  |

The hues skip red (20–40) and amber (60–90), and stay clear of them under protanopia and deuteranopia; that's why the palette starts at 170, not 150. A course shows as a 3 px rule (`w-rule`) in lists and blocks, or a 6 px dot (`size-dot`) in compact spots, always beside its code. In the week routine a block is filled in its group's hue, and a folded corner in a deep shade of it says there is an exam, a deadline or a change.

The database enum `course_color` keeps its original 10 names; `courseSlot` in `features/routine/model.ts` maps each to a hue (lime and rose share hues with emerald and fuchsia). The picker offers one value per hue.

**Avatars** use the same eight hues at low chroma (`--avatar-*`, light `L 0.89 C 0.05`, dark `L 0.38 C 0.07`), picked from a hash of the user id, with initials in the foreground colour.

**Classroom tiles** use the same hues, bright and saturated in both themes (`--classroom-*`, `L 0.76 C 0.12`, the most that keeps every hue inside sRGB), with dark initials (`--classroom-ink`). A classroom is a rounded square and a person is a circle, so the two never read as the same thing. An admin can swap the initials for one of 6 abstract patterns (`components/ClassroomIcon.tsx`, ink at a few opacities on the same tone, filling the tile) or upload a photo (256 px WebP, rounded-square crop) in Settings → Picture.

### Colour check

`npm run check:colors` reads `index.css` and fails if any text token misses AA on any surface or state layer, a course marker misses 3:1 against the page, avatar initials miss AA, a colour falls outside sRGB, or a status colour comes within ΔE 0.08 (OKLab) of another status colour or any course hue in normal vision, protanopia or deuteranopia (Machado 2009 simulation). `npm run check:colors -- --write` refreshes the output below.

Adjacent course hues are close for colour-blind readers (blue and indigo almost merge under deuteranopia). That's the cost of eight calm hues at one lightness; it's acceptable because a course is never identified by colour alone, the code is always next to it.

<!-- colour-check:start -->

Generated by `npm run check:colors`. All checks pass.

### Light

Page background #f6f7fa. Text, worst case over every surface and state layer:

| Text                   | Worst ratio | On                     | AA   |
| ---------------------- | ----------- | ---------------------- | ---- |
| foreground             | 13.01       | selected on background | pass |
| muted-foreground       | 5.99        | selected on background | pass |
| faint                  | 4.62        | selected on background | pass |
| accent                 | 4.83        | selected on background | pass |
| destructive            | 4.54        | selected on background | pass |
| status-changed-text    | 4.75        | selected on background | pass |
| primary-foreground     | 6.29        | primary                | pass |
| primary-foreground     | 7.90        | primary-hover          | pass |
| accent-foreground      | 6.29        | accent                 | pass |
| destructive-foreground | 5.90        | destructive            | pass |

Markers against the page and cards (needs 3:1). Avatar initials: worst 11.94:1. Classroom initials: worst 8.01:1.

| Marker        | Colour  | Worst ratio | 3:1  |
| ------------- | ------- | ----------- | ---- |
| course-green  | #2e8269 | 4.31        | pass |
| course-teal   | #138282 | 4.32        | pass |
| course-cyan   | #217d96 | 4.38        | pass |
| course-blue   | #4077a3 | 4.47        | pass |
| course-indigo | #5d6fa6 | 4.57        | pass |
| course-violet | #7a659e | 4.67        | pass |
| course-plum   | #8c5f8f | 4.72        | pass |
| course-pink   | #995b79 | 4.74        | pass |
| ring          | #4f46e5 | 5.85        | pass |

Colour distance (OKLab ΔE). Status colours must stay 0.08 apart from each other and from every course. Course-to-course is reported only: courses are always named by their code too.

| Vision       | Closest status pair                     | Closest course pair     | Status check |
| ------------ | --------------------------------------- | ----------------------- | ------------ |
| normal       | 0.128 (status-cancelled / course-pink)  | 0.039 (green / teal)    | pass         |
| protanopia   | 0.100 (status-changed / course-green)   | 0.018 (indigo / violet) | pass         |
| deuteranopia | 0.085 (status-cancelled / course-green) | 0.006 (blue / indigo)   | pass         |

### Dark

Page background #070915. Text, worst case over every surface and state layer:

| Text                   | Worst ratio | On                  | AA   |
| ---------------------- | ----------- | ------------------- | ---- |
| foreground             | 12.02       | selected on popover | pass |
| muted-foreground       | 6.97        | selected on popover | pass |
| faint                  | 5.04        | selected on popover | pass |
| accent                 | 4.61        | selected on popover | pass |
| destructive            | 4.88        | selected on popover | pass |
| status-changed-text    | 7.65        | selected on popover | pass |
| primary-foreground     | 5.40        | primary             | pass |
| primary-foreground     | 6.36        | primary-hover       | pass |
| accent-foreground      | 6.80        | accent              | pass |
| destructive-foreground | 7.08        | destructive         | pass |

Markers against the page and cards (needs 3:1). Avatar initials: worst 8.54:1. Classroom initials: worst 8.01:1.

| Marker        | Colour  | Worst ratio | 3:1  |
| ------------- | ------- | ----------- | ---- |
| course-green  | #70ccae | 9.83        | pass |
| course-teal   | #5ecbcb | 9.80        | pass |
| course-cyan   | #65c6e4 | 9.68        | pass |
| course-blue   | #7fbef3 | 9.51        | pass |
| course-indigo | #9eb5f8 | 9.32        | pass |
| course-violet | #c1a9ee | 9.13        | pass |
| course-plum   | #d8a1db | 9.03        | pass |
| course-pink   | #e89dc0 | 9.00        | pass |
| ring          | #8b8bfa | 6.43        | pass |

Colour distance (OKLab ΔE). Status colours must stay 0.08 apart from each other and from every course. Course-to-course is reported only: courses are always named by their code too.

| Vision       | Closest status pair                     | Closest course pair   | Status check |
| ------------ | --------------------------------------- | --------------------- | ------------ |
| normal       | 0.114 (status-exam / course-indigo)     | 0.043 (green / teal)  | pass         |
| protanopia   | 0.102 (status-changed / course-green)   | 0.020 (blue / indigo) | pass         |
| deuteranopia | 0.086 (status-cancelled / course-green) | 0.007 (blue / indigo) | pass         |

<!-- colour-check:end -->

## Space and shape

- 4 px grid: 4, 8, 12, 16, 24, 32. Half steps aren't allowed (lint enforced), except 2 px lines. Course markers have named sizes: `rule` 3 px and `dot` 6 px.
- Named gaps: `section` 32 px between page sections; `page` gutter 16 px on phones and 32 px from 768 px; `row` 56 px minimum list row.
- `h-control`: 44 px on touch, 36 px with a mouse (`pointer: fine`). Touch targets never drop below 44 px.
- Radius: `sm` 4, `md` 8, `lg` 12, `xl` 16, `2xl` 24, `full` for pills. Buttons, segmented controls and nav items are pills. Inputs use `lg`, sheets and dialogs `2xl`.
- One shadow, `shadow-overlay`, used only on things that float (menus, popovers, sheets, toasts).

## Motion

One easing: `ease-standard`, `cubic-bezier(0.2, 0, 0, 1)`. 150 ms for popovers, menus and state changes; 200 ms for sheets, sidebar width and view changes. Only these move: sheets, popovers, the sidebar, view and range changes, and list items being inserted or removed. Nothing bounces. `prefers-reduced-motion` turns transitions and animations off globally.

- **Glass navigation** (`glass` in `index.css`): the class card's frosted pane. The phone's bottom nav blurs the page that scrolls under it. The sidebar floats 8 px off the edges over the class card's artwork (`RailArtwork`), in the colour of the class the card shows; indigo without one. Phones don't load that artwork.
- **Sidebar:** the DOM is the same in the rail and the full sidebar. Only the width animates; rows fill it, icons sit in a control-sized cell at a fixed x (`px-rail-pad`), and labels fade. A rail row is a circle. The logo is the toggle on wide screens: the lockup is clipped to its mark in the rail and widens into the wordmark.
- **Theme switch:** picking Light or Dark reveals the new theme in a circle growing from the logo's mark (View Transitions, 450 ms, the one motion longer than 200 ms). Without View Transitions, with reduced motion, or when the OS changes the theme, it switches at once.

## Themes

- System by default. The account menu has a System / Light / Dark choice, stored under `inferoom:theme`.
- An inline script in `index.html` sets `.dark` on `<html>` and the `theme-color` meta before first paint, so there's no flash. `src/lib/theme.ts` keeps them in sync afterwards, follows the OS while on System, and follows other tabs.
- **Logo in light mode:** the brand SVGs are white-on-transparent, so in light mode every logo variant falls back to the gradient app icon for now. A dark-ink lockup and mark need exporting from Figma.

## Page header

One title per page (`text-2xl` semibold), one context line under it (`text-sm` muted: classroom, date, count), and controls on the right. There's no second big heading in the page body. Sections inside use `SectionHeader`.

## Components

Every interactive control has hover, pressed, focus-visible, disabled and (where it acts) loading states, in both themes. Focus is a 2 px `ring` outline with a 2 px offset, applied globally on `:focus-visible`.

| Component         | File                                          | Notes                                                                                                                                    |
| ----------------- | --------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------- |
| Button            | `components/ui/button.tsx`                    | Pill. `default`, `secondary`, `outline`, `ghost`, `destructive`, `link`. `loading` keeps the width and shows a spinner                   |
| Segmented control | `components/SegmentedControl.tsx`             | Radio group. Theme, pick-one form fields                                                                                                 |
| List row          | `components/ListRow.tsx`                      | The one row: leading column, 3 px course rule, title, meta, trailing. `past` fades, `current` uses the accent, `struck` for cancelled    |
| Section header    | `components/SectionHeader.tsx`                | `text-sm` semibold, faint count, optional action                                                                                         |
| Page header       | `components/PageHeader.tsx`                   | Title, context, actions                                                                                                                  |
| Empty state       | `components/states/EmptyState.tsx`            | A still orbit (closed ring, dot resting on it; only loading spins), title, one line saying what comes next, one action. No illustrations |
| Skeleton          | `components/ui/skeleton.tsx`                  | Same shape and size as the content it stands in for, so nothing shifts                                                                   |
| Sheet             | `components/ui/sheet.tsx`                     | Bottom sheet with a grab handle on phones, right panel (384 px) from 768 px                                                              |
| Popover / Tooltip | `components/ui/popover.tsx`, `tooltip.tsx`    | 150 ms, `shadow-overlay`                                                                                                                 |
| Toast             | `components/ui/sonner.tsx`                    | Follows the theme. Undo goes in the toast's action                                                                                       |
| Avatar            | `components/UserAvatar.tsx`, `lib/avatar.ts`  | Photo, or initials on one of eight soft tones from the user id (the same tone everywhere)                                                |
| Role badge        | `components/RoleBadge.tsx`                    | Admin and Moderator only. Members get no badge                                                                                           |
| Member sheet      | `features/members/components/MemberSheet.tsx` | Avatar, name, role, bio, section, joined date, student ID (admins and moderators only). Never the email                                  |
| Popup row         | `components/FieldRow.tsx`                     | One fact you can change: icon, then the value. An arrow means choose, a line under it means type. Choices open over the empty right side |
| Popup scroll      | `components/ScrollFade.tsx`                   | While there is more below, the end fades under an arrow that nudges down                                                                 |

## Class card

The first thing on the dashboard (`NowNext`, `CardArtwork`, `cardArt.ts`): a 52 px strip of artwork over a frosted pane. Together with the small cards under it, it's the one place where the logo is recoloured and cropped, and where a course's hue is a fill. Each course has its own shades and pattern, set by its colour and code.

- **Before class:** the logo rests half outside the right edge, its dot above the glass.
- **In class:** it rolls onto a tile and giant shapes cut from its curves fan out: straight in dark mode, tilted 30 degrees in light mode, so no edge meets the glass. The line above the glass fills as the class goes on.
- **Done for today:** the logo is back at rest and its dot has set behind the glass.
- **Day off:** the logo close up, in the colour of the next class.
- **Motion:** 760 ms, only `transform` and `opacity` for the artwork; instant with reduced motion.
- **Spacing:** 8 px inside a group, 16 px between groups and around the card, as the eye sees it.
- **Status words** are mixed towards the text colour so they keep 4.5:1 over any shade.

## Dashboard

Under the class card, each thing appears once (`sections.ts` sorts them, `DashboardOverview` lays them out):

- **Small cards** (`UrgentCards`), only for what can't wait: deadlines and exams today or tomorrow. No icons, bold or sharp artwork, so the class card stays the loudest thing: only a hint of the logo, close up and in the class card's colour, behind the same glass (`LogoGlass`). Each exam or deadline keeps its own placement. Two kinds share a row, each as wide as its text needs. Several of a kind share a card with a faint "+1" in the corner; tapping it takes the full width and lists them, with an arrow in that corner to close it.
- **Later today**, or **Tomorrow** once today's classes are over. Cancelled classes stay, struck through and not counted.
- **Upcoming**: exams, deadlines and changed classes in the next 7 days. If there are none, the next exam within about two months.
- **Lists** (`FoldingList`, `DashboardRow`) have a quiet heading, a count and a line out to the arrow. They start open; folded, the first row stays, and the device remembers it. No cards, icons, bold or row dividers. Exams go by their course, with the exam's name on the right.

## Lint

`eslint/design-scale.js` (`design/scale`) fails the build on half-step spacing, off-scale text sizes (`text-lg`, `text-4xl` and up, arbitrary px) and weights other than normal and semibold.
