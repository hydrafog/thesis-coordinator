# Thesis Coordinator documentation

Thesis Coordinator manages a bachelor thesis from coordinator selection and topic approval through supervision, defense scheduling, dossier verification, and committee grading. It replaces email threads and spreadsheets with a role-aware workflow for students, coordinators, committee members, committee presidents, secretaries, and administrators.

This documentation describes the **current checkout**. Every page, component, route, server action, data entity, event, environment variable, and feature is mapped from the source. Where behavior is target-only or not yet implemented, the page says so explicitly.

## Documentation status

- Source of truth for data is [`prisma/schema.prisma`](../prisma/schema.prisma); there is no committed `prisma/migrations/` history. Local and Docker setup applies schema with `prisma db push`.
- The original product brief referenced `.prototype/thesis_coordinator.pdf`; the `.prototype/` directory contains an in-progress Typst/PDF prototype (`thesis_coordinator.typ`, `thesis_coordinator.pdf`) that is not shipped code.
- Requirements language ("should", "must") in [Features](features/index.md) describes what the implemented workflow guarantees; read the [Security](security-compliance/security.md) page for the exact, current set of authorization checks and known gaps.

## Product stages

| Stage | Scope | Entry | Exit |
|---|---|---|---|
| Topic approval | Coordinator discovery, capacity, proposal submission, approval, revision requests, assignment record | Student onboarding | Approved proposal with assignment PDF and private conversation |
| Supervision | Milestones, private messaging, versioned drafts, chapter reviews, similarity checks, supervisor report | Approved assignment | Locked final submission and supervisor report |
| Defense | Dossier verification, 20-minute slots, committee grading, minutes, result | Verified dossier | Closed grading session and recorded minutes |

```mermaid
flowchart LR
    A[Topic approval<br/>proposal and assignment] --> B[Supervision<br/>drafts and feedback]
    B --> C[Defense<br/>slots and grading]
```

## Roles

Six roles (`UserRole` in Prisma); a user may hold several.

- **Student**: select a coordinator, submit proposals, track milestones, upload drafts, message the supervisor, submit the defense dossier, view results.
- **Coordinator**: supervise 5–7 students, receive proposals, decide, review drafts, set milestones, run similarity checks, submit a supervisor report, lock final submissions, view the gradebook.
- **Committee member**: inspect the defense dossier, record scores independently, view live average.
- **Committee president**: everything a committee member can do, plus close grading sessions. (Closing is not restricted to presidents in code; see [Live gradebook](features/live-gradebook.md).)
- **Secretary**: administrator-grade access to accounts, committees, schedule, dossiers, reports, reminders.
- **Administrator**: same administration access as secretary; correct locked submissions; manage accounts and roles.

## Technology baseline

| Layer | Technology |
|---|---|
| UI and server | Next.js 16 (App Router), React 19, TypeScript 6, custom CSS design system (no Tailwind/shadcn), Zod 4 |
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
| **Design system** | [Design](development/design.md) — tokens, theming, UI primitives, accessibility |
| Feature reviewer | [Features](features/index.md) — one page per capability |
| Operator | [Deployment](deployment/docker-compose.md) -> [CI/CD](deployment/ci-cd.md) -> [Backups](operations/backups.md) |
| Security reviewer | [Security & compliance](security-compliance/index.md) |

### Architecture pages

[Overview](architecture/index.md) · [High-level](architecture/high-level.md) · [Data model](architecture/data-model.md) · [Database schema](architecture/database-schema.md) · [Thesis workflow](architecture/thesis-workflow.md) · [Real-time events](architecture/realtime.md) · [File storage](architecture/file-storage.md) · [PDF generation](architecture/pdf-generation.md)

### Development pages

[Overview](development/index.md) · [Project structure](development/project-structure.md) · [Pages](development/pages.md) · [Component catalog](development/components.md) · [Design system](development/design.md) · [Coding style](development/coding-style.md) · [Validation](development/validation.md) · [Testing](development/testing.md) · [Team responsibilities](development/team-responsibilities.md)

### Feature pages

[Overview](features/index.md) · [Authentication & profile](features/authentication-profile.md) · [Topic proposal](features/topic-proposal.md) · [Approval & deadlines](features/approval-deadlines.md) · [Private messaging](features/private-messaging.md) · [Files & submissions](features/files-submissions.md) · [Review & similarity](features/review-similarity.md) · [Defense scheduling](features/defense-scheduling.md) · [Defense file](features/defense-file.md) · [Live gradebook](features/live-gradebook.md)
