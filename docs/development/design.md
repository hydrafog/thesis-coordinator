# Design system

Thesara uses a hand-built, accessible, custom-CSS design system with **no Tailwind CSS and no shadcn/ui**. Styles are modular mobile-first CSS files (`min-width` queries only, no `vh` units) aggregated by [`src/styles/globals.css`](../../src/styles/globals.css) and imported at the app root in [`src/app/layout.tsx`](../../src/app/layout.tsx). Typed React primitives live in [`src/core/ui/`](../../src/core/ui/), are barrel-exported via [`src/core/ui/index.ts`](../../src/core/ui/index.ts), and never import feature modules.

The exhaustive per-page component map is in [Pages](pages.md).

## Style architecture

```text
src/styles/
├── globals.css              # master import order below
├── tokens/palette.css       # Stone light, Night dark, Steel Blue accent, semantic tones
├── tokens/scale.css         # font families, fluid type scale, spacing, radii, layout
├── tokens/motion.css        # durations, easings, keyframes, reduced-motion overrides
├── tokens/theme.css         # semantic surface/text/border/accent/tone variables
├── base/reset.css           # border-box, root text/zoom scaling, a11y utilities
├── base/elements.css        # heading/link defaults, focus rings, skip-link
├── layout/shell.css         # sidebar, mobile bar, unobstructed topbar, right inspector
├── layout/grid.css          # workspace/rail/grid/stack/cluster/auth-page
├── components/controls.css  # buttons, tabs, inputs, toggles, inspector triggers
├── components/surfaces.css  # panels, metrics, kv rows, resource rows, date chips
├── components/data.css      # aligned tables, tree-list milestones, grades, agenda
├── components/feedback.css  # badges, feedback banners, empty states, braille bars
├── components/people.css    # DiceBear squircle avatars, person rows
├── components/chat.css      # conversation split, message bubbles, composer, typing
└── components/dialog.css    # native dialog + backdrop + animation
```

Import order in `globals.css`: tokens -> base -> layout -> components (`controls`, `surfaces`, `data`, `feedback`, `people`, `chat`, `dialog`).

## Root layout and local fonts

`src/app/layout.tsx` sets `<html lang="en" data-theme-mode="light" data-text-size="100" data-zoom="100" suppressHydrationWarning>`, mounts the pre-paint appearance boot script (`getAppearanceBootScript`), renders `<IconSprite />` and `<a class="skip-link" href="#main">`, and binds four local font families from [`assets/fonts/`](../../assets/fonts/) via `next/font/local`:

- **Darker Grotesque** (`800`, `--font-brand`) — wordmark and brand lockup (`THESARA`).
- **Red Hat Display** (`400`, `500`, `600`, `--font-display`) — page titles, section headers, and metric numbers.
- **IBM Plex Sans** (`400`, `500`, `600`, `--font-sans`) — body copy, forms, tables, and chat.
- **Space Grotesk** (`500`, `600`, `--font-mono`) — metadata pills, tabular numbers, route paths, and compact badges.

Metadata title is `Thesara`, description is `Bachelor thesis supervision and defense management`, and the favicon uses the inline Thesara crest SVG.

## Color tokens

- **Light mode (Stone)**: `--stone-000 #ffffff` surfaces on `--stone-050 #f6f6f5` canvas, hairline borders `--stone-200 #e2e2de`, high-contrast ink `--ink-900 #1b1c1e`, muted ink `--ink-600 #5c5e63`.
- **Dark mode (Night)**: `#111214` canvas, `#181a1d` primary surfaces, `#22252a` elevated controls, `#2d3138` hairline borders, `#eceef2` primary text, `#9aa2b0` muted text.
- **Single Steel-Blue Accent**: `--accent-500 #3569a8` (light) / `#5a93d8` (dark), with hover, active, soft tint, and high-contrast `--color-text-on-accent` tokens.
- **Semantic tones**: success (`#1f7a4c` / `#3fb97a`), warning (`#a35c00` / `#e3a03d`), danger (`#b42318` / `#f06a61`), info (Steel Blue), and neutral.

Components consume semantic variables from `tokens/theme.css` (`--color-canvas`, `--color-surface`, `--color-text`, `--color-line`, `--accent`, `--tone-*-bg`, `--tone-*-fg`), never raw hex literals.

## Typography, spacing, and radii

- **Type scale**: `--text-display`, `--text-title`, `--text-heading`, `--text-body` (`1rem`), `--text-description`, `--text-caption`, `--text-micro`. Tabular numerals apply to metrics, dates, grades, and counts.
- **Spacing**: 4px grid (`--space-1` `0.25rem` through `--space-12` `3rem`).
- **Radii**: crisp editorial corners (`--radius-sm 4px`, `--radius-md 6px`, `--radius-lg 8px`, `--radius-pill 999px`).
- **Layout**: `--sidebar-width 15rem`, `--inspector-width 25rem` (`400px` right slide-in drawer), `--header-height 3.5rem`, `--control-height 2.5rem`, `--touch-target 2.75rem` (`44px`).
- **Motion**: short 100ms–220ms cubic transitions with `prefers-reduced-motion`, `forced-colors`, and `prefers-reduced-transparency` support.

## Appearance preferences

`<html>` carries `data-theme-mode="light|dark"`, `data-text-size="100|115|130"`, and `data-zoom="100|110|120"`. Defaults are native scale: `light / 100 / 100`. State is managed by `src/core/ui/appearance/state.ts` and `AppearanceSettings` (`src/core/ui/appearance/controls.tsx`), persisted in `localStorage["thesara.appearance.v2"]`, synchronized across tabs via the `thesara:appearance-change` event, and surfaced inside the right-side **Settings** inspector opened from the sidebar footer gear button (as well as `/onboarding`).

## UI component primitives (`src/core/ui`)

All primitives are barrel-exported from `src/core/ui/index.ts`. Server-safe unless marked `"use client"`.

| Component | Source | Key props / behavior |
|---|---|---|
| `AppShell` (`"use client"`) | `app-shell.tsx` | Mobile bar, sidebar with `BrandMark` + `THESARA` wordmark, unboxed nav sections, footer `AccountMenu`, unobstructed topbar with `PageTopbarTriggers`, `workspace-stage`, and slide-in right `InspectorDrawer`. |
| `InspectorProvider` (`"use client"`) | `inspector.tsx` | Context + hooks (`useInspector`, `PageTopbarTriggers`, `InspectorDrawer`) managing the `400px` right contextual panel, `Escape` dismissal, mobile backdrop, and `aria-expanded` / `aria-controls`. |
| `AccountMenu` & `SettingsInspectorContent` (`"use client"`) | `account-menu.tsx` | Compact sidebar footer card (`Avatar` + name + plain role + `44px` Settings gear button) opening the Settings inspector with appearance controls, `/onboarding` link, demo account switcher, and sign out. |
| `Avatar` (`"use client"`) | `avatar.tsx` | DiceBear 9.x Thumbs squircle avatar (`sm`, `md`, `lg`) seeded by display name only, rendered via `next/image` (`unoptimized`) with client `onError` initials fallback. |
| `Button` | `button.tsx` | `forwardRef<HTMLButtonElement>`, variants `primary|tonal|secondary|outline|ghost|danger`, sizes `sm|md|lg`, `icon`, `iconOnly`, `action`, `dataId`, `label`. |
| `StatusBadge` / `Badge` | `status-badge.tsx` | Maps workflow keys (`submitted`, `approved`, `rejected`, `changes-requested`, `draft`, `needs-work`, `ok`, `pending`, `complete`, `waiting`, `missing`, `finalized`, `full`, `locked`, `superseded`) to semantic tones. |
| `BrailleBar` | `progress.tsx` | `16px` square blue-dot progress track (`role="progressbar"`, `--progress`, `data-complete`) used for thesis milestones and chapter deadlines. |
| `CapacityBar` / `PlacesMeter` | `progress.tsx` | Advisor quota indicators (`role="progressbar"` and segmented `role="img"`). |
| `Icon` / `IconSprite` / `FileIcon` / `BrandMark` | `icon.tsx` | MingCute SVG sprite (`#i-*`), `#i-thesara-mark` crest, and typed `FileIcon` indicators for PDF, ZIP, and generic files. |
| `Dialog` / `DialogActions` (`"use client"`) | `dialog.tsx` | Native `<dialog>` modal with `showModal`, `cancel` and backdrop close, and action footer. |
| `Panel` (`"use client"`) | `panel.tsx` | Collapsible surface container for secondary summaries. |
| `Table` | `table.tsx` | Aligned data table primitives (`Table`, `TableHeader`, `TableBody`, `TableRow`, `TableHead`, `TableCell`) with numeric alignment. |
| `Person` | `person.tsx` | Compact identity lockup rendering `Avatar`, display name, and optional subtitle. |
| `Metric`, `EmptyState`, `DateChip` | `metric.tsx`, `empty-state.tsx`, `date-chip.tsx` | Editorial KPI tile, accessible `role="status"` empty state, and tabular `<time>` date chip. |

## Navigation (`navigationForRoles`)

`WorkspaceLayout` (`src/features/identity/presentation/workspace-layout.tsx`, server) wraps authenticated routes in `AppShell` using `navigationForRoles(roles)`:

- **Student**: `My Thesis` (`/supervision`), `Find an Advisor` (`/proposals`), `Messages` (`/messages`), `Defense & Grade` (`/defense`).
- **Advisor**: `Home` (`/overview`), `My Students` (`/students`), `Messages` (`/coordinator/messages`), `Defense` (`/coordinator/schedule`).
- **Committee** (without Advisor role): `Defense` (`/coordinator/schedule?tab=grading`).
- **Administration** (`ADMINISTRATOR` / `SECRETARY`): `Accounts` (`/accounts`), `Committees` (`/committees`), `Schedule` (`/admin/schedule`), `Dossiers` (`/dossiers`), `Reports` (`/reports`).

Settings and profile access live in the sidebar footer Settings inspector (with direct link to `/onboarding` for profile editing and email verification).

## Accessibility standards

- Skip link (`#main`) and `:focus-visible` outlines using `--color-focus`.
- Native `<dialog>`, `role="status"`, `role="progressbar"`, `role="tablist"` / `role="tab"` (`aria-selected`), `aria-expanded`, `aria-controls="context-inspector"`, `aria-current="page"`, and `aria-live` in chat.
- Minimum `44px` touch targets for icon controls (`mobile-bar`, Settings button, inspector close button).
- Full `prefers-reduced-motion`, `forced-colors`, and `prefers-reduced-transparency` support.
