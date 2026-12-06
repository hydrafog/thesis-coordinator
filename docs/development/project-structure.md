# Project structure

Feature-sliced Next.js 16 App Router repository. `src/core` holds shared infrastructure independent of features; `src/features/<name>` owns domain rules, repositories, services, presentation, and server actions; `src/app` holds thin routes and API handlers; `src/styles` holds the modular Thesara custom CSS design system; `assets/` stores organized brand, banner, font, and screenshot assets.

## Top-level tree

```text
.
├── .github/                  # CI (quality.yml) + Dependabot
├── .prototype/               # Interactive Thesara reference prototype
├── assets/
│   ├── banners/              # README light/dark section banner SVGs
│   ├── brand/                # Thesara crest + light/dark README hero SVGs
│   ├── fonts/                # Local .woff2 fonts (Darker Grotesque, IBM Plex Sans, Red Hat Display, Space Grotesk)
│   └── screenshots/          # Light and dark application screen grids
├── docs/                     # Repository documentation (MkDocs/Typst compatible)
├── prisma/                   # schema.prisma + seed.mjs (no migrations/)
├── scripts/                  # export/, project/, validation/ scripts
├── src/
│   ├── app/                  # App Router pages, route groups, API handlers
│   ├── core/                 # Shared infrastructure & UI primitives
│   ├── features/             # 8 vertical feature slices
│   ├── lib/                  # Date, format, and Zod helpers
│   ├── styles/               # Modular Thesara CSS design system
│   ├── types/                # Global environment typings
│   └── middleware.ts         # Edge auth and role gating
├── tests/                    # Vitest unit tests mirroring src/
├── docker-compose.yml
├── Dockerfile
├── flake.nix
├── lefthook.yml
├── next.config.ts
├── package.json
└── tsconfig*.json
```

## `src/app`

Route groups `(auth)`, `(student)`, `(coordinator)`, and `(admin)` share `WorkspaceLayout` without adding URL segments.

```text
src/app/
├── layout.tsx                           # Root layout, local fonts, boot script, IconSprite
├── page.tsx                             # Role-aware redirect to default home
├── (auth)/
│   ├── sign-in/page.tsx                 # Public Thesara sign-in
│   └── onboarding/page.tsx              # Profile, email verification, appearance
├── (student)/
│   ├── layout.tsx                       # WorkspaceLayout
│   ├── supervision/page.tsx             # My Thesis (Student home)
│   ├── proposals/page.tsx               # Find an Advisor
│   ├── messages/page.tsx                # Student messages
│   └── defense/page.tsx                 # Defense & Grade
├── (coordinator)/
│   ├── layout.tsx                       # WorkspaceLayout
│   ├── overview/page.tsx                # Advisor Home
│   ├── students/page.tsx                # My Students (Requests + Chapter Feedback & Deadlines)
│   └── coordinator/
│       ├── messages/page.tsx            # Advisor messages
│       └── schedule/page.tsx            # Defense (Schedule + Grading tabs)
├── (admin)/
│   ├── layout.tsx                       # WorkspaceLayout
│   ├── accounts/page.tsx                # Accounts administration (Admin home)
│   ├── committees/
│   │   ├── page.tsx                     # Examination committees
│   │   └── committee-controls.tsx       # Local client controls
│   ├── admin/schedule/
│   │   ├── page.tsx                     # Staff defense schedule
│   │   └── schedule-controls.tsx        # Local client controls
│   ├── dossiers/page.tsx                # Defense dossier verification
│   └── reports/page.tsx                 # Staff placeholder
└── api/
    ├── auth/[...nextauth]/route.ts
    ├── auth/verify/route.ts
    ├── files/[...key]/route.ts
    ├── messages/route.ts
    ├── reminders/dispatch/route.ts
    ├── submissions/route.ts
    └── supervisor-reports/route.ts
```

## `src/core`

- `auth/`: Auth.js config, edge config, session helpers (`getSessionUser`, `requireUser`, `requireRole`), `domain.ts` (`canAccessPath`, `defaultHomePathForRoles`), `demo-accounts.ts`.
- `config/`: Typed environment access (`app-config.ts`).
- `db/`: Prisma singleton (`prisma.ts`) and `runInTransaction`.
- `errors/`: `DomainError`, `runAction`, `errorResponse`.
- `events/`: Socket.IO server (`server.ts`), channel authorization (`authorization.ts`), publisher (`publisher.ts`), browser client (`client.ts`).
- `logging/`: Structured JSON logger (`logger.ts`).
- `mail/`: Nodemailer transport and Thesara plain-text email templates (`templates.ts`).
- `pdf/`: Hand-rolled Assignment PDF builder (`assignment.tsx`) and Defense Minutes generator (`minutes.tsx`).
- `storage/`: MinIO S3 adapter, HMAC download grants (`signed-url.ts`), upload validation helpers.
- `ui/`: Thesara primitives (`app-shell.tsx`, `inspector.tsx`, `account-menu.tsx`, `appearance/state.ts`, `appearance/controls.tsx`, `avatar.tsx`, `button.tsx`, `date-chip.tsx`, `dialog.tsx`, `empty-state.tsx`, `icon.tsx`, `metric.tsx`, `panel.tsx`, `person.tsx`, `progress.tsx`, `status-badge.tsx`, `table.tsx`, `index.ts`).

## `src/features`

Each slice organizes `domain/`, `data/`, `service/` (when needed), `presentation/`, `actions.ts`, and `index.ts`:

- `identity`: profiles, advisor directory, role navigation (`domain/role.ts`), sign-in, account administration.
- `proposals`: topic submission, revision, atomic quota-guarded decisions.
- `supervision`: `StudentThesisView`, `StudentTable`, `StudentDetailInspector`, `StudentFeedbackPanel`, `MilestoneList`, `DeadlineForm`, reminders, assignment PDF storage.
- `submissions`: versioned PDF/ZIP uploads, `VersionList`, `LockControl`, file authorization.
- `review`: `ChapterAnnotator`, `SimilarityReport` (`local-shingle-containment`), `SupervisorReportForm`.
- `messaging`: `MessagesWorkspace`, `ConversationList`, `ChatPanel`, `AttachmentPicker`.
- `defense`: `DefenseTabs`, `ScheduleBoard`, `SlotEditor`, `DossierChecklist`, committees, conflict checks.
- `grading`: `GradeEntry`, `LiveAverage`, `SessionControls`, weighted mean, minutes recording.

## Dependency rules

- `src/core` never imports from `src/features` or `src/app`.
- `src/features/<name>/domain` contains pure logic without Next.js or Prisma dependencies.
- `src/app` delegates business logic to feature repositories, services, and actions.

See [Architecture](../architecture/index.md), [Pages](pages.md), and [Coding style](coding-style.md).
