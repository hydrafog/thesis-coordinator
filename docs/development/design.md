# Design system

The design system is a hand-built, accessible, custom-CSS system. There is **no Tailwind CSS and no shadcn/ui**. Styles are modular CSS files aggregated by [`src/styles/globals.css`](../../src/styles/globals.css) and imported at the app root in [`src/app/layout.tsx`](../../src/app/layout.tsx). Typed React primitives live in [`src/core/ui/`](../../src/core/ui/), exported via [`src/core/ui/index.ts`](../../src/core/ui/index.ts), and never import domain/feature code.

The exhaustive per-page component map is in [Pages](pages.md).

## Style architecture

```text
src/styles/
├── globals.css              # master; import order below
├── tokens/palette.css       # color primitives + accents
├── tokens/scale.css         # type scale, spacing, radii, layout, zoom
├── tokens/motion.css        # Atlassian durations/easings/curves, keyframes
├── tokens/theme.css         # semantic tokens; light + dark + accents
├── base/reset.css           # border-box, margins, html zoom, a11y
├── base/elements.css        # element defaults, focus, skip-link
├── layout/shell.css         # app shell, sidebar, topbar, cards
├── layout/grid.css          # workspace/rail/grid/stack/cluster
├── components/controls.css  # buttons, fields, tabs, disclosure, swatches
├── components/surfaces.css  # panels, kv, metric, records, dates
├── components/data.css      # tables, file-list, milestones, grades, agenda
├── components/feedback.css  # badges, feedback, empty, progress, places
├── components/people.css    # person/avatar
├── components/chat.css      # chat, bubbles, composer, typing
└── components/dialog.css    # native dialog + backdrop + animation
```

Import order in `globals.css`: tokens → base → layout → components (`controls`, `surfaces`, `data`, `feedback`, `people`, `chat`, `dialog`).

## Root layout

`src/app/layout.tsx`: `<html lang="en" data-theme-mode="light" data-accent="vermilion" data-zoom="140" suppressHydrationWarning>`, inline appearance boot script (`getAppearanceBootScript`, avoids FOUC), **Source Sans 3** (`next/font/google`, latin, 400/500/600/700, `--font-sans`, `display: swap`, `body.className`), `<IconSprite/>`, `<a class="skip-link" href="#main">`, global `globals.css`. Metadata title `Thesis Coordinator`, description `Bachelor thesis supervision and defense management`.

## Color

Primitives (`tokens/palette.css`): `--ink-900 #162456`, `--ink-800 #273872`, `--ink-600 #4d5e94`, `--ink-200/100/050` (alpha); `--paper-000 #fff`, `--paper-050 #f7f8fa`, `--paper-100 #eef1f5`, `--paper-200 #e2e6ed`; `--night-000…900` dark scale (`#0e1014…#e2e8f4`); tones `--tone-success #059458`, `--tone-success-deep #035e65`, `--tone-warning #d97706`, `--tone-warning-deep #b45309`, `--tone-danger #be2111`, `--tone-info #273872`, `--tone-neutral #4d5e94`, `--tone-white #fff`; accents `--accent-{vermilion,pink,teal,amber,violet}` + `-deep`/`-warm` (`vermilion #df3422`, `pink #ea2b7b`, `teal #08969f`, `amber #d97706`, `violet #763fe6`).

Semantic (`tokens/theme.css`, remapped per `[data-theme-mode]` + `[data-accent]`): `--color-canvas`, `--color-surface`, `--color-surface-muted`, `--color-surface-sunken`, `--color-surface-hover`, `--color-text`, `--color-text-soft`, `--color-text-muted`, `--color-text-on-accent`, `--color-line`, `--color-line-strong`, `--color-line-subtle`, `--color-scrim`, `--color-control`, `--color-focus`, `--accent`, `--accent-deep`, `--accent-warm`, `--accent-fill`, `--color-accent-tint`, `--color-accent-tint-strong`, `--tone-*-bg`, `--tone-*-fg`. Components consume semantic tokens, never raw hex.

## Typography & scale

`--font-sans` Source Sans 3 + system fallback. `--text-display 2.5rem`, `--text-title 1.75rem`, `--text-heading 1.25rem`, `--text-body 1rem`, `--text-description .9375rem`, `--text-caption .8125rem`; leading `1.15/1.2/1.3/1.5/1.45/1.4`; weights `400/500/600/700`; `--tracking-label .06em`. Base `html { zoom: var(--site-zoom) }` with `--site-zoom` `1.25|1.4|1.55` (`data-zoom` `125|140|155`, default `140`).

## Spacing, radii, borders, motion

4px grid `--space-1 .25rem` … `--space-4 1rem`, `--space-5`, `--space-6`, `--space-8`, `--space-10`, `--space-12`. `--radius-sm 6`, `--radius-md 8`, `--radius-lg 12`, `--radius-pill 999`. `--border-width 1px`, `--border-width-strong 2px`, `--shadow-overlay:none`. Layout `--sidebar-width 15rem`, `--rail-width 19rem`, `--content-max 76rem`, `--header-height 4rem`, `--control-height 2.75rem`, `--dialog-width 32rem`, `--chat-*`, `--z-*`. Motion sourced from **Atlassian**: `--motion-duration-instant/xshort(100)/short/long(250)/xlong/…`, easings `--motion-ease-{in,out,out-subtle,in-out,cubic}`, component tokens `--motion-{button,modal,blanket,toast,sidebar,tab}-*`, keyframes `motion-fade-*`, `motion-dialog-*`, `motion-toast-*`, `motion-view-enter`. Button hover 100ms; dialog enter 250 / exit 200. `prefers-reduced-motion`, `forced-colors`, `prefers-reduced-transparency` supported.

## Theming

`<html>` data attributes: `data-theme-mode="light|dark"`, `data-accent="vermilion|pink|teal|amber|violet"`, `data-zoom="125|140|155"`. Defaults `light / vermilion / 140`. `AppearanceSettings` + `useAppearance()`; persisted `localStorage["thesis-coordinator.appearance.v1"]`; cross-tab `thesis-coordinator:appearance-change`; `read/save/apply`, `subscribe`. `.swatch[data-accent]`. Rendered on `/onboarding`.

## UI component primitives (`src/core/ui`)

All barrel-exported. Server-safe unless `"use client"`. `...props` passthrough.

| Component | Source | Key props / notes |
|---|---|---|
| `Button` / `Badge` alias `StatusBadge` | `button.tsx`, `status-badge.tsx` | `Button`: `forwardRef`, `variant` `primary\|secondary\|outline\|ghost\|danger`, `size` `sm\|md\|lg`, `icon`, `iconOnly`, `action`, `dataId`, `label`, `type=button`. (`secondary/outline/danger/lg` variants exist; styling partial.) `StatusBadge`: `status`, `tone`, `label`, `children`; `StatusKey`; `STATUS_MAP`. |
| `StatusBadge` | `status-badge.tsx` | `StatusKey` = `submitted\|approved\|rejected\|changes-requested\|draft\|needs-work\|ok\|pending\|complete`; tones `info\|success\|danger\|warning\|neutral`; unknown status → neutral + raw label. `Badge = StatusBadge`. |
| `Dialog` (`"use client"`) | `dialog.tsx` | `open`, `onClose`, `title`, `children`, `actions`, `id`, `className`; native `<dialog>` `showModal`, `cancel`→onClose, backdrop click→onClose, `Icon`. **`DialogActions`**. |
| `Table` | `table.tsx` | `Table`, `TableHeader`, `TableBody`, `TableRow`, `TableHead{numeric}`, `TableCell{numeric}`, `wrapClassName`. |
| `Icon` / `IconSprite` | `icon.tsx` | `<use href="#i-name">`; `name`, `small`, `sprite`. `IconSprite` 22 symbols (`document-2-line`, `chat-1-line`, `shield-line`, `settings-1-line`, `search-line`, `notification-line`, `add-line`, `arrow-up-line`, `arrow-down-line`, `up-line`, `send-line`, `check-circle-line`, `circle-line`, `grid-line`, `users-line`, `calendar-line`, `clipboard-line`, `upload-line`, `sun-line`, `moon-line`, `close-line`, `menu-line`). |
| `Metric` | `metric.tsx` | `label`, `value`, `unit`, `meter`, `...div`. |
| `EmptyState` | `empty-state.tsx` | `title`, `text`, `action`, `role="status"`, `...div`. |
| `Panel` (`"use client"`) | `panel.tsx` | `id`, `title`, `children`, `defaultCollapsed`, `className`; collapsible header `Icon`. |
| `Person` | `person.tsx` | `name`, `sub`, `avatar`, computed initials. |
| `DateChip` | `date-chip.tsx` | `date`, `<time>`, ISO day, padded day + `en-US` short month; `--/---`. |
| `CapacityBar` | `progress.tsx` | `used`, `max`, `role="progressbar"`, `--progress`, `N of M places filled`. |
| `PlacesMeter` | `progress.tsx` | `used`, `max`, `role="img"`, segmented `.places__mark[data-filled]`. |
| `AppearanceSettings` + `useAppearance` | `appearance-controls.tsx` | theme/accent/zoom controls. |
| `AccountMenu` (`"use client"`) | `account-menu.tsx` | `userName`, `userEmail`, `roleLabel`, `demoAuthEnabled`, `onSignOut`, `onNavigate`; `/onboarding`, sign-out; demo switch `signIn("credentials",{email,password:"demo123"})`. |
| `AppShell` (`"use client"`) | `app-shell.tsx` | `ShellNavItem`, `ShellNavGroup`, `userName`, `userEmail`, `roleLabel`, `demoAuthEnabled`, `navigation`, `onSignOut`, `children`; `ROUTE_TITLES`; sidebar/topbar/mobile `nav-open`; embeds `AccountMenu`. |

`WorkspaceLayout` (identity, server) builds `AppShell` `navigation={navigationForRoles(roles)}`, `roleLabel={formatPrimaryRole(roles)}`, `onSignOut={signOutAction}`.

### Navigation (`navigationForRoles`)

- Workspace: `/overview`, `/onboarding` (+Profile & settings).
- Student: `/proposals`, `/supervision`, `/messages`; `/defense`, `/results`.
- Coordinator: `/students`, `/review`, `/coordinator/messages`, `/coordinator/schedule`; `/gradebook`.
- Committee (+coordinator): `/gradebook`.
- Staff: `/accounts`, `/committees`, `/admin/schedule`, `/dossiers`, `/reports`.

## Accessibility standards

- Skip link to `#main`; `:focus-visible` rings `--color-focus`.
- Native `<dialog>`; `role="status"`; `role="progressbar"`; `role="img"`; `aria-current`; `aria-label`; `aria-live` in chat; `sr-only`.
- `prefers-reduced-motion`, `forced-colors`, `prefers-reduced-transparency`.
- Source Sans 3, high contrast, no layout shift.

## Feature presentation components

See [Pages](pages.md). 23 `"use client"` + 4 server components (`WorkspaceLayout`, `MessagesWorkspace`, `ConversationList`, `VersionList`); 27 total. Realtime only `ChatPanel` (`useChannel`) + `CoordinatorDirectory` (own socket).
