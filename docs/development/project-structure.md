# Project structure

Thesara is a feature-sliced Next.js 16 App Router repository. Shared infrastructure lives under `src/core`, vertical feature slices live under `src/features`, thin routes and route-scoped `_page/` helpers live under `src/app`, modular CSS lives under `src/styles`, and organized brand, banner, font, and screenshot assets live under `assets/`.

## Top-level tree

The layout below shows the primary directories at the repository root.

```text
.
├── .github/                  # CI (quality.yml) + Dependabot
├── .prototype/               # Interactive Thesara reference prototype
├── assets/
│   ├── banners/              # README light/dark section banner SVGs
│   ├── brand/                # Thesara crest + light/dark README hero SVGs
│   ├── fonts/                # Local .woff2 fonts (Darker Grotesque, IBM Plex Sans, Red Hat Display, Space Grotesk)
│   └── screenshots/          # Transparent light and dark application screen grids
├── docs/                     # Repository documentation
├── prisma/                   # schema.prisma + seed.mjs (no migrations/)
├── scripts/                  # export/, project/, validation/ scripts
├── src/
│   ├── app/                  # App Router pages, route groups, _page/ helpers, API handlers
│   ├── core/                 # Shared infrastructure and UI primitives
│   ├── features/             # 9 vertical feature slices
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

## App Router tree (`src/app`)

Route groups `(auth)`, `(student)`, `(coordinator)`, and `(admin)` share `WorkspaceLayout`, `loading.tsx`, and `error.tsx` boundaries without altering URLs. Non-trivial pages split data loading and section rendering into sibling `_page/` modules so every file stays at or below 300 lines.

```text
src/app/
├── layout.tsx                           # Root layout, local fonts, boot script, IconSprite
├── page.tsx                             # Role-aware redirect to default home
├── (auth)/
│   ├── error.tsx, loading.tsx
│   ├── sign-in/page.tsx                 # Public Thesara sign-in
│   └── onboarding/page.tsx              # Profile, email verification, display preferences
├── (student)/
│   ├── error.tsx, layout.tsx, loading.tsx
│   ├── supervision/                     # My Thesis (Student home) + _page/{data,sections}.tsx
│   ├── proposals/page.tsx               # Find an Advisor
│   ├── messages/page.tsx                # Student messages
│   └── defense/                         # Defense & Grade + _page/{data,sections}.tsx
├── (coordinator)/
│   ├── error.tsx, layout.tsx, loading.tsx
│   ├── overview/                        # Advisor Home + _page/{client-shell,data,sections}.tsx
│   ├── students/                        # My Students + _page/prompt.tsx
│   └── coordinator/
│       ├── messages/page.tsx            # Advisor messages
│       └── schedule/                    # Defense (Schedule + Grading tabs) + _page/{grading,mapping}.ts
├── (admin)/
│   ├── error.tsx, layout.tsx, loading.tsx
│   ├── accounts/page.tsx                # Accounts administration (Admin home)
│   ├── committees/                      # Committees + committee-controls/ + _page/{data,sections}.tsx
│   ├── admin/schedule/                  # Admin Schedule + schedule-controls.tsx + _page/{mapping,rail}.tsx
│   ├── dossiers/                        # Defense Dossiers + _page/view.tsx
│   └── reports/                         # Reports & Audit Log + _page/{data,sections}.tsx
└── api/
    ├── auth/[...nextauth]/route.ts
    ├── auth/verify/route.ts
    ├── files/[...key]/route.ts
    ├── messages/route.ts
    ├── reminders/dispatch/route.ts
    ├── reports/{grades,schedule}/route.ts
    ├── submissions/route.ts
    └── supervisor-reports/route.ts
```

## Shared infrastructure (`src/core`)

Shared modules keep zero imports from `src/features` or `src/app`.

- `auth/`: Auth.js config (`config/`, `config.ts`), edge config, session and role guards (`session.ts`, `guards.ts`, `roles.ts`), `domain.ts`, `demo-accounts.ts`.
- `config/`: Typed environment configuration (`app-config.ts`).
- `db/`: Prisma singleton (`prisma.ts`) and transaction helper (`transaction.ts`).
- `documents/`: PDF text extraction (`pdf-text.ts`).
- `errors/`: `DomainError`, `runAction`, and HTTP error mapping.
- `events/`: Socket.IO server (`socket-server/`, `socket-server.ts`, `main.ts`), channel authorization, publisher (`bus.ts`), and browser client (`client.ts`).
- `logging/`: Structured JSON logger (`logger.ts`).
- `mail/`: Nodemailer transport and Thesara plain-text email templates.
- `pdf/`: Hand-rolled Assignment PDF (`assignment.tsx`, `simple-pdf.ts`) and Defense Minutes (`minutes/`, `minutes.tsx`).
- `reports/`: CSV and PDF schedule/grades formatters (`export-formatters.ts`).
- `storage/`: MinIO S3 adapter, HMAC download grants (`signed-url.ts`), and multipart upload guard (`upload-request.ts`).
- `ui/`: Modular Thesara primitives (`app-shell/`, `appearance/`, `account-menu/`, `dialog/`, `inspector.tsx`, `avatar.tsx`, `button.tsx`, `date-chip.tsx`, `empty-state.tsx`, `icon.tsx`, `metric.tsx`, `panel.tsx`, `person.tsx`, `progress.tsx`, `route-boundaries.tsx`, `status-badge.tsx`, `table.tsx`, `toast.tsx`, `index.ts`).

## Feature slices (`src/features`)

Each vertical slice organizes `domain/`, `data/`, optional `service/`, modular `presentation/` folders, `actions/` or `actions.ts`, and `index.ts`.

- `identity`: Profiles (`profile-form/`), advisor directory (`coordinator-directory/`), role navigation (`domain/role.ts`), sign-in (`sign-in-form/`), workspace shell (`workspace-layout.tsx`), and accounts administration (`accounts-manager/`).
- `proposals`: Topic submission and revision (`proposal-form/`, `proposal-list.tsx`), atomic quota-guarded decisions (`decision-panel/`, `proposal-repository/`).
- `supervision`: Student thesis view (`student/thesis-view/`), advisor student roster and feedback (`student/table/`, `student/detail-inspector.tsx`, `student/feedback-panel.tsx`, `student/topbar-triggers.tsx`), milestones (`milestone-list/`, `deadline-form/`), reminders, and assignment PDF storage.
- `submissions`: Versioned PDF/ZIP uploads (`upload-form/`, `supervision-upload-controls.tsx`, `version-list.tsx`), final locking (`lock-control/`), and file access authorization.
- `review`: Chapter annotations (`chapter-annotator/`), local shingle similarity (`similarity-report/`), and advisor reports (`supervisor-report-form/`).
- `messaging`: Supervision inbox and single/multi-thread chat (`messages-workspace.tsx`, `conversation-list.tsx`, `chat-panel/`, `attachment-picker.tsx`).
- `defense`: Consolidated defense tabs (`defense-tabs/`), schedule board (`schedule-board/`), slot editor (`slot-editor/`), dossier checklist (`dossier-checklist/`), committees, and conflict checks (`actions/`).
- `grading`: Committee grade entry (`grade-entry/`), weighted mean readout (`live-average.tsx`), session close controls (`session-controls/`), and minutes recording (`actions/`).
- `reports`: Searchable and filterable staff audit log viewer (`reports-viewer/`).

See [Architecture](../architecture/index.md), [Pages](pages.md), [Design system](design.md), and [Coding style](coding-style.md).
