# Project structure

`src/app` contains thin App Router routes, `src/features` contains use cases, `src/core` contains shared infrastructure (`src/core/ui` holds design-system primitives), `src/styles` contains the modular custom CSS design system, `src/lib` contains utilities and validation, `src/types` contains ambient types. Keep feature imports directed inward toward domain/data boundaries; shared `core` code never imports feature modules. `src/middleware.ts` enforces auth + role gating at the edge.

Feature layout: `src/features/<feature>/{domain,data,service?,presentation,actions.ts,index.ts}`. `service/` exists for `messaging`, `review`, `submissions`; every feature has `actions.ts` server actions (`"use server"`) and an `index.ts`.

The Socket.IO server is compiled separately with `tsconfig.events.json`. Modules reachable from `src/core/events/main.ts` must use relative imports; the `@/` alias is not rewritten in compiled output. `next.config.ts` sets `serverExternalPackages: ["pdf-parse"]`. Path alias `@/* → ./src/*`, strict TS, `moduleResolution: bundler`, `noEmit`, Node 22+.

## App router

```text
src/app/
├── layout.tsx                 # root: Source Sans 3, IconSprite, skip-link, appearance boot, theme attrs
├── page.tsx                   # / redirect by role
├── middleware.ts              # (at src/middleware.ts) edge auth + role gate
├── (auth)/
│   ├── sign-in/page.tsx       # public
│   └── onboarding/page.tsx    # auth; ProfileForm in WorkspaceLayout
├── (student)/                 # WorkspaceLayout; routes below
│   ├── layout.tsx
│   ├── proposals/page.tsx
│   ├── supervision/page.tsx
│   ├── messages/page.tsx
│   ├── defense/page.tsx
│   └── results/page.tsx
├── (coordinator)/             # WorkspaceLayout
│   ├── layout.tsx
│   ├── overview/page.tsx      # shared; branches coordinator/student
│   ├── students/page.tsx
│   ├── review/page.tsx
│   ├── gradebook/page.tsx
│   ├── coordinator/schedule/page.tsx
│   ├── coordinator/messages/page.tsx
│   └── ...
├── (admin)/                   # WorkspaceLayout; staff
│   ├── layout.tsx
│   ├── accounts/page.tsx
│   ├── committees/page.tsx + committee-controls.tsx
│   ├── admin/schedule/page.tsx + schedule-controls.tsx
│   ├── dossiers/page.tsx
│   └── reports/page.tsx       # currently returns null
└── api/
    ├── auth/[...nextauth]/route.ts
    ├── auth/verify/route.ts
    ├── submissions/route.ts
    ├── messages/route.ts
    ├── supervisor-reports/route.ts
    ├── reminders/dispatch/route.ts
    └── files/[...key]/route.ts
```

Route groups `(auth)/(student)/(coordinator)/(admin)` do not change URLs. No `loading`, `error`, `not-found`, `global-error`, or `template` files exist. No `(committee)` group. See [Pages](pages.md) for the exhaustive per-page map.

## Features

```text
src/features/
├── identity/        # auth profiles, roles, accounts, onboarding, workspace shell
├── proposals/       # topic proposals, decisions, capacity, assignment trigger
├── supervision/     # milestones, reminders, assignment records, supervised theses
├── submissions/     # versioned PDF/ZIP drafts, locking, file access, storage
├── review/          # chapter annotations, similarity, supervisor report
├── messaging/       # private conversations, attachments, read receipts, typing
├── defense/         # committees, 20-min slots, dossier, scheduling conflicts
├── grading/         # grading session, grades, live mean, minutes
└── (feature)/index.ts
```

There are no `src/features/reviews`/`similarity` split; review covers both. No `src/core/jobs`.

## Core infrastructure

```text
src/core/
├── auth/      # NextAuth config, edge config, domain rules, roles, guards, session, demo accounts
├── config/    # app-config env
├── db/        # prisma singleton, runInTransaction
├── documents/ # pdf-parse text extraction
├── errors/    # DomainError, ActionResult, runAction, errorResponse
├── events/    # channels, bus, socket server, client hook, authorization, main
├── logging/   # JSON logger
├── mail/      # nodemailer transport, templates
├── pdf/       # assignment (raw PDF-1.4), minutes (plain-text .pdf key)
├── storage/   # MinIO client, HMAC signed URLs, multipart parsing
└── ui/        # design-system primitives
```

## Styles

```text
src/styles/
├── globals.css     # master, imports below in order
├── tokens/         # palette.css, scale.css, motion.css, theme.css
├── base/           # reset.css, elements.css
├── layout/         # shell.css, grid.css
└── components/     # controls, surfaces, data, feedback, people, chat, dialog
```

## Elsewhere

- `src/lib/utils/{date,format}.ts`, `src/lib/validation/schemas.ts`
- `src/types/env.d.ts`
- `prisma/schema.prisma`, `prisma/seed.mjs`
- `scripts/export/` (docs + code exporters), `scripts/project/`, `scripts/validation/`
- `tests/core`, `tests/features` (Vitest); `lefthook.yml`; `.github/workflows/quality.yml`, `.github/dependabot.yml`
- `Dockerfile`, `docker-compose.yml`, `flake.nix`, `.envrc`, `.direnv`, `dist/`, `out/`, `exports/`

See [Architecture](../architecture/index.md), [Pages](pages.md), and [Design](design.md).
