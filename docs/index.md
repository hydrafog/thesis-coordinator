# Thesara documentation

Thesara manages a bachelor thesis from advisor selection and topic approval through supervision, defense scheduling, dossier verification, and committee grading. It replaces email threads and spreadsheets with a role-aware workflow for students, advisors, committee members, committee presidents, secretaries, and administrators.

This documentation describes the **current checkout**. Every page, component, route, server action, data entity, event, environment variable, and feature maps directly to the source tree. Where behavior is target-only or omitted from the UI, the relevant page states so explicitly.

## Documentation status

- Source of truth for data is [`prisma/schema.prisma`](../prisma/schema.prisma); there is no committed `prisma/migrations/` history. Local and Docker setup apply the schema with `prisma db push`.
- In the user interface and documentation, the supervising faculty role is labeled **Advisor**; in PostgreSQL and Prisma, that role and profile model remain `UserRole.COORDINATOR` and `CoordinatorProfile` to preserve schema and API compatibility.
- The `.prototype/` directory holds the interactive reference prototype that defines the Thesara visual system and layout grammar.
- Requirements language ("should", "must") in [Features](features/index.md) describes what the workflow guarantees; see [Security](security-compliance/security.md) for the exact authorization checks and known gaps.

## Product stages

| Stage | Scope | Entry | Exit |
|---|---|---|---|
| Topic approval | Advisor discovery, capacity, proposal submission, approval, edit requests, assignment record | Student onboarding | Approved proposal with assignment PDF and private conversation |
| Supervision | Milestones, private messaging, versioned drafts, chapter feedback, similarity checks, advisor report | Approved assignment | Locked final submission and advisor report |
| Defense | Dossier verification, 20-minute slots, committee grading, minutes, final grade | Verified dossier | Closed grading session and recorded minutes |

```mermaid
flowchart LR
    A[Topic approval<br/>proposal and assignment] --> B[Supervision<br/>drafts and feedback]
    B --> C[Defense<br/>slots and grading]
```

## Roles

Six roles (`UserRole` in Prisma); a user may hold several.

- **Student** (`STUDENT`): browse advisors (`/proposals`), submit and revise proposals, track milestones and upload drafts (`/supervision`), message the advisor (`/messages`), and follow defense readiness, slot details, and final grades (`/defense`).
- **Advisor** (`COORDINATOR`): supervise 5–7 students, review activity from `Home` (`/overview`), decide proposals and manage deadlines, draft feedback, similarity checks, locks, and advisor reports (`/students`), message students (`/coordinator/messages`), and view defense schedules and committee grading (`/coordinator/schedule`).
- **Committee member** (`COMMITTEE_MEMBER`): inspect candidate dossiers, record scores independently, and view the live average in `/coordinator/schedule?tab=grading`.
- **Committee president** (`COMMITTEE_PRESIDENT`): everything a committee member can do, plus close grading sessions. (Closing is not restricted to presidents in code; see [Live gradebook](features/live-gradebook.md).)
- **Secretary** (`SECRETARY`): staff access to accounts (`/accounts`), committees (`/committees`), schedule (`/admin/schedule`), dossiers (`/dossiers`), and reports (`/reports`).
- **Administrator** (`ADMINISTRATOR`): same administration access as secretary; manage accounts and roles; correct locked submissions.

## Technology baseline

| Layer | Technology |
|---|---|
| UI and server | Next.js 16 (App Router), React 19, TypeScript 6, custom CSS design system (`src/styles/`, no Tailwind/shadcn), local bundled fonts (`assets/fonts/` via `next/font/local`), Zod 4 |
| Identity | Auth.js v5 (`next-auth` 5.0.0-beta.32) with Google OAuth + Credentials demo provider; `jwt` sessions; role assignments |
| Persistence | PostgreSQL 16, Prisma ORM 6 (`prisma-client-js`) |
| Real-time events | Socket.IO 4, separate Node events server |
| File storage | MinIO (S3-compatible), single private bucket, app-issued HMAC download grants |
| PDF handling | Hand-rolled PDF-1.4 builder + plain-text minutes; `pdf-parse` for text extraction only |
| Notifications | Nodemailer over SMTP, plain-text templates |
| Deployment | Docker Compose, multi-stage Dockerfile, GitHub Actions, Nix, Lefthook |
| Runtime | Node.js >= 22, pnpm >= 10.12.1 |

## Documentation map

| Audience | Start here |
|---|---|
| New contributor | [Getting started](getting-started/index.md) -> [Installation](getting-started/installation.md) -> [Quickstart](getting-started/quickstart.md) |
| Implementer | [Architecture](architecture/index.md) -> [Project structure](development/project-structure.md) -> [Data model](architecture/data-model.md) -> [Database schema](architecture/database-schema.md) |
| **Page & component map** | [Pages](development/pages.md) · [Component catalog](development/components.md) — every page, every component inside it, data, actions, realtime |
| **Design system** | [Design](development/design.md) — Stone/Night/Steel-Blue tokens, local fonts, inspector shell, UI primitives, accessibility |
| Feature reviewer | [Features](features/index.md) — one page per capability |
| Operator | [Deployment](deployment/docker-compose.md) -> [CI/CD](deployment/ci-cd.md) -> [Backups](operations/backups.md) |
| Security reviewer | [Security & compliance](security-compliance/index.md) |

### Architecture pages

[Overview](architecture/index.md) · [High-level](architecture/high-level.md) · [Data model](architecture/data-model.md) · [Database schema](architecture/database-schema.md) · [Thesis workflow](architecture/thesis-workflow.md) · [Real-time events](architecture/realtime.md) · [File storage](architecture/file-storage.md) · [PDF generation](architecture/pdf-generation.md)

### Development pages

[Overview](development/index.md) · [Project structure](development/project-structure.md) · [Pages](development/pages.md) · [Component catalog](development/components.md) · [Design system](development/design.md) · [Coding style](development/coding-style.md) · [Validation](development/validation.md) · [Testing](development/testing.md) · [Team responsibilities](development/team-responsibilities.md)

### Feature pages

[Overview](features/index.md) · [Authentication & profile](features/authentication-profile.md) · [Topic proposal](features/topic-proposal.md) · [Approval & deadlines](features/approval-deadlines.md) · [Private messaging](features/private-messaging.md) · [Files & submissions](features/files-submissions.md) · [Review & similarity](features/review-similarity.md) · [Defense scheduling](features/defense-scheduling.md) · [Defense file](features/defense-file.md) · [Live gradebook](features/live-gradebook.md)
