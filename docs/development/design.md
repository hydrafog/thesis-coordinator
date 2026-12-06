# Design system

Thesara relies on a custom Cascading Style Sheets (CSS) design system without Tailwind CSS or component frameworks. Modular mobile-first stylesheets aggregate in [`src/styles/globals.css`](../../src/styles/globals.css) and load once at the application root in [`src/app/layout.tsx`](../../src/app/layout.tsx). Typed React primitives live under [`src/core/ui/`](../../src/core/ui/), export through [`src/core/ui/index.ts`](../../src/core/ui/index.ts), and keep zero imports from feature slices.

Per-route placement and server data flows live in [the page and component map](pages.md).

## Style architecture

Stylesheets load in four cascading layers so design tokens feed base defaults, layout shells, and interface components without specificity conflicts. Media queries use `min-width` breakpoints exclusively, and viewport heights use `svh` units rather than raw `vh`.

The table below lists the stylesheet layers in the exact import order declared by `src/styles/globals.css`.

| Layer | File | Responsibility |
|---|---|---|
| Tokens | `tokens/palette.css` | Defines the Stone light scale, Night dark scale, Steel Blue accent, and semantic tone primitives. |
| Tokens | `tokens/scale.css` | Sets font stacks, fluid type scale, spacing multiples, radii, and layout dimensions. |
| Tokens | `tokens/motion.css` | Declares transition durations, progressive ease-out curves, keyframes, and reduced-motion overrides. |
| Tokens | `tokens/theme.css` | Maps primitive values onto semantic surface, text, border, accent, and tone variables per theme mode. |
| Base | `base/reset.css` | Applies border-box sizing, root text scaling, page zoom, and screen-reader utility rules. |
| Base | `base/elements.css` | Styles native headings, links, focus outlines, and the keyboard skip link. |
| Layout | `layout/shell.css` | Positions the mobile bar, sticky left sidebar, topbar, workspace stage, right inspector drawer, and centered authentication card. |
| Layout | `layout/grid.css` | Provides stack, split, cluster, and legacy two-column container helpers. |
| Components | `components/controls.css` | Styles buttons, segmented tabs, text fields, inline selects, search fields, choices, and disclosures. |
| Components | `components/surfaces.css` | Styles editorial cards, section headings, metrics grids, key-value lists, milestone trees, resource rows, and date chips. |
| Components | `components/data.css` | Styles aligned comparison tables, grade entry rows, and defense schedule agendas. |
| Components | `components/feedback.css` | Styles borderless status badges, alert banners, empty states, toasts, and square-dot braille progress bars. |
| Components | `components/people.css` | Styles squircle avatars and compact identity rows. |
| Components | `components/chat.css` | Styles single-thread and multi-thread supervision messaging layouts, message bubbles, and the composer bar. |
| Components | `components/dialog.css` | Styles native `<dialog>` modals, backdrops, and open or close transitions. |

## Root layout and typography

The root layout in `src/app/layout.tsx` configures `<html lang="en" data-theme-mode="light" data-text-size="100" data-zoom="100" suppressHydrationWarning>`, injects the pre-paint appearance script from `getAppearanceBootScript` to prevent a flash of unstyled content, mounts `<IconSprite />`, and provides `<a class="skip-link" href="#main">`. Application metadata sets the title to `Thesara`, sets the description to `Bachelor thesis supervision and defense management`, and serves an inline Thesara crest favicon.

Four web font families load locally from [`assets/fonts/`](../../assets/fonts/) through `next/font/local` so the browser makes zero external font requests. Each family serves one distinct typographic role listed below.

- *Darker Grotesque* at weight `800` (`--font-wordmark`) renders the uppercase `THESARA` sidebar and sign-in wordmark.
- *Red Hat Display* at weights `400`, `500`, and `600` (`--font-display`) renders page titles, card headings, and display numerals.
- *IBM Plex Sans* at weights `400`, `500`, and `600` (`--font-sans`) renders body copy, form controls, tables, and conversation messages.
- *Space Grotesk* at weights `500` and `600` (`--font-mono`) renders metadata pills, tabular counts, timestamps, and numeric scores.

## Color tokens

Components consume semantic tokens from `tokens/theme.css` rather than raw color values so light and dark themes swap without component-level overrides. Every primary interactive control and accent treatment derives from one restrained hue to preserve calm academic hierarchy.

The table below summarizes the core semantic surface, ink, border, accent, and status tokens across both themes.

| Token role | Light theme (*Stone*) | Dark theme (*Night*) | Usage |
|---|---|---|---|
| Canvas ground | `#F6F6F5` | `#141517` | Full-viewport page backdrop behind sidebar and workspace cards. |
| Primary surface | `#FFFFFF` | `#1B1C1E` | Sidebar, cards, tables, dialogs, and right inspector background. |
| Muted surface | `#EFEFED` | `#232528` | Metric tiles, tab tracks, account card, and incoming chat bubbles. |
| Hairline border | `#E2E2DE` | `#2B2E33` | Single-pixel dividers around cards, sidebar, inputs, and table rows. |
| Primary ink | `#1B1C1E` | `#ECECE9` | Headings, body copy, table cells, and active controls. |
| Muted ink | `#5C5E63` | `#A6AAB2` | Subtitles, secondary labels, timestamps, and helper captions. |
| Primary accent (*Steel Blue*) | `#3569A8` | `#4F84C4` | Primary action fills, active links, progress dots, and focus cues. |
| Accent tint | `#EBF2FA` | `#1B2B40` | Borderless active nav items, tonal buttons, and outgoing chat bubbles. |
| Success, warning, danger | `#1F7A4C`, `#A35C00`, `#B42318` | `#3FB97A`, `#E3A03D`, `#F06A61` | Borderless semantic status badges and destructive confirmation controls. |

## Spacing, radii, and motion

Layout rhythm follows a `4px` spacing scale from `--space-1` (`0.25rem`) through `--space-12` (`3rem`). Surface geometry favors crisp rectangular edges using `--radius-sm` (`4px`) for controls, badges, inputs, and squircle avatars and `--radius-md` (`6px`) for cards, sidebar, and inspector containers.

Shell dimensions reserve `240px` (`15rem`) for the sticky left sidebar, `400px` (`25rem`) for the slide-in contextual right inspector, and `44px` (`--touch-min`) for icon button targets. Transitions run between `100ms` and `240ms` along a progressive ease-out curve (`cubic-bezier(0.22, 1, 0.36, 1)`) and collapse cleanly when `prefers-reduced-motion` is active.

## Appearance preferences

Display preferences live in `src/core/ui/appearance/state.ts` and bind to three root attributes on `<html>`: `data-theme-mode` (`light` or `dark`), `data-text-size` (`100`, `115`, or `130`), and `data-zoom` (`100`, `110`, or `120`). Native scale defaults to `light`, `100`, and `100`.

Client controls in `src/core/ui/appearance/controls.tsx` persist normalized state under `localStorage["thesara.appearance.v2"]` and synchronize open tabs through the `thesara:appearance-change` window event. Users adjust preferences from the right-side Settings inspector opened via the sidebar footer gear button or from the full profile page at `/onboarding`.

## Core interface primitives

Every shared primitive exports from `src/core/ui/index.ts` and remains server-safe unless marked `"use client"`. Feature modules compose these primitives without duplicating layout or control CSS.

The table below catalogs the primitives under `src/core/ui/`.

| Primitive | Source path | Role |
|---|---|---|
| `AppShell` | `src/core/ui/app-shell.tsx`, `app-shell/bars.tsx`, `app-shell/nav.tsx` | Renders the mobile bar, left sidebar without numeric nav badges, unobstructed topbar, workspace stage, and right inspector drawer. |
| `InspectorProvider` | `src/core/ui/inspector.tsx` | Coordinates the `400px` contextual right drawer, `PageTopbarTriggers` buttons, topbar primary actions, subtitle overrides, and Escape-key dismissal. |
| `AccountMenu` | `src/core/ui/account-menu.tsx`, `account-menu/use-switch.ts` | Renders the compact sidebar footer card and the `SettingsInspectorContent` drawer for appearance, `/onboarding`, demo switching, and sign out. |
| `Avatar` | `src/core/ui/avatar.tsx` | Displays a DiceBear 9.x Thumbs squircle portrait seeded solely by display name with an automatic initials fallback on image error. |
| `Button` | `src/core/ui/button.tsx` | Provides forwarded-ref buttons across `primary`, `tonal`, `secondary`, `outline`, `ghost`, and `danger` variants plus `sm`, `md`, and `lg` sizes. |
| `StatusBadge` | `src/core/ui/status-badge.tsx` | Maps thesis, proposal, dossier, and grading status keys onto borderless semantic tone pills (`Badge` exports as an alias). |
| `BrailleBar` | `src/core/ui/progress.tsx` | Renders a `16px` square-dot progress track alongside `CapacityBar` and `PlacesMeter` advisor quota indicators. |
| `Icon` and `FileIcon` | `src/core/ui/icon.tsx` | Mounts the MingCute SVG sprite, the `#i-thesara-mark` crest (`BrandMark`), and color-coded PDF, ZIP, and document file icons. |
| `Dialog` | `src/core/ui/dialog.tsx`, `dialog/use-element.ts` | Wraps the native `<dialog>` element with modal backdrop close, Escape handling, and `DialogActions` footers. |
| `Table` | `src/core/ui/table.tsx` | Provides `Table`, `TableHeader`, `TableBody`, `TableRow`, `TableHead`, and `TableCell` with tabular numeric alignment. |
| `Person`, `Metric`, `EmptyState`, `DateChip`, `Panel`, `ToastProvider` | `person.tsx`, `metric.tsx`, `empty-state.tsx`, `date-chip.tsx`, `panel.tsx`, `toast.tsx` | Provide compact identity lockups, key-figure tiles, `role="status"` empty states, calendar chips, collapsible summaries, and transient notifications. |
| Route boundaries | `src/core/ui/route-boundaries.tsx` | Renders consistent loading skeletons and error recovery cards for App Router segment boundaries. |

## Workspace navigation

`WorkspaceLayout` in `src/features/identity/presentation/workspace-layout.tsx` resolves the authenticated user on the server and passes role-specific navigation groups from `navigationForRoles` into `AppShell`. Sidebar items render clean icon-and-label rows with zero numeric count pills so pending work surfaces through topbar `Alerts` and `Deadlines` inspector triggers instead.

The list below shows the navigation routes assigned to each role group.

- Students navigate `My Thesis` (`/supervision`), `Messages` (`/messages`), and `Defense & Grade` (`/defense`), reaching `Find an Advisor` (`/proposals`) from their thesis card and advisor inspector.
- Advisors navigate `Home` (`/overview`), `My Students` (`/students`), `Messages` (`/coordinator/messages`), and `Defense` (`/coordinator/schedule`).
- Examination committee members without an advisor role land directly on `Defense` (`/coordinator/schedule?tab=grading`).
- Administrators and secretaries navigate `Accounts` (`/accounts`), `Committees` (`/committees`), `Defense schedule` (`/admin/schedule`), `Defense dossiers` (`/dossiers`), and `Reports & audit log` (`/reports`).

## Accessibility

Every screen starts with a keyboard skip link targeting `#main` and displays visible `:focus-visible` outlines using `--color-focus`. Semantic roles and attributes cover native `<dialog>` modals, `role="status"` announcements, `role="progressbar"` tracks, `role="tablist"` and `aria-selected` tabs, `aria-expanded` and `aria-controls="context-inspector"` drawer triggers, `aria-current="page"` navigation items, and `aria-live="polite"` chat logs.

Icon-only controls maintain a `44px` minimum touch target, and all styles honor `prefers-reduced-motion`, `forced-colors`, and `prefers-reduced-transparency` media queries.
