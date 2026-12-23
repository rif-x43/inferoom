# Inferoom design system

Each screen should answer "what does a student need to know right now?" in under 3 seconds, on a phone, over mobile data. The system is kept small so every screen looks the same without anyone having to think about it.

Tokens live in [`src/styles/index.css`](../src/styles/index.css). The living reference is the dev-only page at `/dev/system`, which shows every token and component in both themes. Change the CSS, this file and that page together.

## Principles

- **One accent.** Indigo marks what matters now: the current class, the selected item, the primary action. Everything else is neutral.
- **Colour is a marker, not a fill.** Status and course colours appear as 2 px rules, small dots and short words. Never as filled blocks of colour behind text.
- **Calm over clever.** No gradients in the app, no decoration, no bounce. The 3D and gradient brand moments stay on landing and login.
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

Semantic tokens; the components never use raw hex.

| Token                      | Light                 | Dark                  | Use                                   |
| -------------------------- | --------------------- | --------------------- | ------------------------------------- |
| `background`               | `#f7f7fa`             | `#07071a`             | Page                                  |
| `card`                     | `#ffffff`             | `#0e0e24`             | Raised surface, inputs                |
| `popover`                  | `#ffffff`             | `#15153a`             | Menus, sheets, dialogs                |
| `hover` / `pressed`        | `#efeff5` / `#e6e6ef` | `#12122e` / `#191940` | Interactive states                    |
| `selected`                 | `#e8e8f6`             | `#1c1c46`             | Selected segment, active nav          |
| `foreground`               | `#15152b`             | `#f2f2fa`             | Primary text                          |
| `muted-foreground`         | `#50506a`             | `#a6a6c4`             | Secondary text                        |
| `faint`                    | `#6b6b85`             | `#8282a6`             | Tertiary text: counts, axis labels    |
| `accent`                   | `#4f46e5`             | `#8b8bfa`             | Accent text, markers, now line, focus |
| `primary`                  | `#4f46e5`             | `#5558e3`             | Filled buttons (white text)           |
| `border` / `border-strong` | `#e4e4ee` / `#cfcfde` | `#20204a` / `#31316a` | Hairlines / inputs and hover          |
| `destructive`              | `#c0262d`             | `#f87171`             | Delete, errors                        |

All three text levels meet WCAG AA (4.5:1) on `background`, `card`, `popover`, `hover` and `selected` in both themes. White on `primary` is 6.3:1 (light) and 5.4:1 (dark).

**Status** (`status-cancelled`, `-changed`, `-late`, `-exam`, `-deadline`, `-holiday`): small dots, 2 px rules and status words. Holidays and today also get a whole-cell tint: `tint-holiday` (9%) and `tint-today` (6%).

**Course palette**: 8 hues (indigo, violet, rose, orange, amber, lime, teal, sky) at one OKLCH lightness and chroma per theme, so a full week reads calm. The older `fuchsia` and `emerald` enum values map to violet and lime. In the routine grid a course gets a 15% tint with a 40% border and `foreground` text; anywhere else it's a rule or dot.

## Space and shape

- 4 px grid: 4, 8, 12, 16, 24, 32. Half steps aren't allowed (lint enforced), except 2 px rules.
- Named gaps: `section` 32 px between page sections; `page` gutter 16 px on phones and 32 px from 768 px; `row` 56 px minimum list row.
- `h-control`: 44 px on touch, 36 px with a mouse (`pointer: fine`). Touch targets never drop below 44 px.
- Radius: `sm` 4, `md` 8, `lg` 12, `xl` 16, `2xl` 24, `full` for pills. Buttons, segmented controls and nav items are pills. Inputs use `lg`, sheets and dialogs `2xl`.
- One shadow, `shadow-overlay`, used only on things that float (menus, popovers, sheets, toasts).

## Motion

One easing: `ease-standard`, `cubic-bezier(0.2, 0, 0, 1)`. 150 ms for popovers, menus and state changes; 200 ms for sheets, sidebar width and view changes. Only these move: sheets, popovers, the sidebar, view and range changes, and list items being inserted or removed. Nothing bounces. `prefers-reduced-motion` turns transitions and animations off globally.

## Themes

- System by default. The account menu has a System / Light / Dark choice, stored under `inferoom:theme`.
- An inline script in `index.html` sets `.dark` on `<html>` and the `theme-color` meta before first paint, so there's no flash. `src/lib/theme.ts` keeps them in sync afterwards, follows the OS while on System, and follows other tabs.
- **Logo in light mode:** the brand SVGs are white-on-transparent, so in light mode every logo variant falls back to the gradient app icon for now. A dark-ink lockup and mark need exporting from Figma.

## Page header

One title per page (`text-2xl` semibold), one context line under it (`text-sm` muted: classroom, date, count), and controls on the right. There's no second big heading in the page body. Sections inside use `SectionHeader`.

## Components

Every interactive control has hover, pressed, focus-visible, disabled and (where it acts) loading states, in both themes. Focus is a 2 px `ring` outline with a 2 px offset, applied globally on `:focus-visible`.

| Component         | File                                          | Notes                                                                                                                            |
| ----------------- | --------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------- |
| Button            | `components/ui/button.tsx`                    | Pill. `default`, `secondary`, `outline`, `ghost`, `destructive`, `link`. `loading` keeps the width and shows a spinner           |
| Segmented control | `components/SegmentedControl.tsx`             | Radio group. Day/Week, filter chips, theme                                                                                       |
| List row          | `components/ListRow.tsx`                      | The one row: leading column, 2 px marker, title, meta, trailing. `past` fades, `current` uses the accent, `struck` for cancelled |
| Section header    | `components/SectionHeader.tsx`                | `text-sm` semibold, faint count, optional action                                                                                 |
| Page header       | `components/PageHeader.tsx`                   | Title, context, actions                                                                                                          |
| Empty state       | `components/states/EmptyState.tsx`            | Small orbit motif, title, one line saying what comes next, one action. No illustrations                                          |
| Skeleton          | `components/ui/skeleton.tsx`                  | Same shape and size as the content it stands in for, so nothing shifts                                                           |
| Sheet             | `components/ui/sheet.tsx`                     | Bottom sheet with a grab handle on phones, right panel (384 px) from 768 px                                                      |
| Popover / Tooltip | `components/ui/popover.tsx`, `tooltip.tsx`    | 150 ms, `shadow-overlay`                                                                                                         |
| Toast             | `components/ui/sonner.tsx`                    | Follows the theme. Undo goes in the toast's action                                                                               |
| Avatar            | `components/UserAvatar.tsx`, `lib/avatar.ts`  | Photo, or initials on a soft tone derived from the user id (the same tone everywhere)                                            |
| Role badge        | `components/RoleBadge.tsx`                    | Admin and Moderator only. Members get no badge                                                                                   |
| Member sheet      | `features/members/components/MemberSheet.tsx` | Avatar, name, role, bio, section, joined date, student ID (admins and moderators only). Never the email                          |

## Lint

`eslint/design-scale.js` (`design/scale`) fails the build on half-step spacing, off-scale text sizes (`text-lg`, `text-4xl` and up, arbitrary px) and weights other than normal and semibold.
