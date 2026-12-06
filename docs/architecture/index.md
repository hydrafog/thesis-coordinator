# Architecture

## System overview

Thesara is a role-aware Next.js 16 application. The web layer renders React Server Components, serves route handlers and server actions, validates input, and enforces session and role checks. Local fonts bundle from `assets/fonts/` via `next/font/local`. PostgreSQL stores workflow state and audit metadata; a private MinIO bucket stores binary files; a separate Socket.IO server pushes live updates; SMTP sends plain-text Thesara notifications.

```mermaid
flowchart LR
    Browser[Browser<br/>HTTPS client] --> Next[Next.js application]
    Next -->|session, role| Auth[Auth.js v5 + PostgreSQL]
    Next -->|workflow state| PG[(PostgreSQL 16)]
    Next -->|private objects| MinIO[(MinIO)]
    Next -->|publish after commit| Socket[Socket.IO events server]
    Socket -->|session check| Next
    Socket -->|membership| PG
    Next -->|SMTP| Mail[Mail relay]
```

There is **no background-job queue or worker**. Notifications, similarity checks, PDF generation, and event publishing run inline in server actions and route handlers. The only additional process is the Socket.IO events server and optional external calls to `POST /api/reminders/dispatch`.

## Layers

- `src/app` — thin App Router routes across `(auth)`, `(student)`, `(coordinator)`, and `(admin)` route groups, plus API handlers under `src/app/api`.
- `src/features/<feature>` — vertical slices with `domain/` (pure rules, Zod schemas, invariants), `data/` (Prisma repositories), `service/` (orchestration), `presentation/` (React components), `actions.ts` (server actions), and `index.ts`.
- `src/core` — shared infrastructure independent of features: `auth`, `config`, `db`, `errors`, `events`, `logging`, `mail`, `pdf`, `storage`, `ui`.
- `src/lib` — edge utilities (`utils/date`, `utils/format`, `validation/schemas`).
- `src/styles` — modular Thesara custom CSS design system (Stone/Night/Steel-Blue tokens, mobile-first).
- `src/middleware.ts` — edge authentication and role gating across all consolidated routes.

See [Project structure](../development/project-structure.md) and the exhaustive [page and component map](../development/pages.md).

## Design principles

- Model the thesis lifecycle explicitly in PostgreSQL state rather than inferring it.
- Present plain-school `Advisor` wording in UI and documentation while preserving `UserRole.COORDINATOR` and `CoordinatorProfile` in Prisma and `/api/*`.
- Enforce authorization server-side for reads and mutations (see [Security](../security-compliance/security.md) for current gaps).
- Keep binary files out of PostgreSQL; store ownership, versions, checksums, and access metadata in relational rows.
- Commit database transactions before emitting events or sending email; event publishing never throws and degrades cleanly.
- Validate all input with Zod at boundaries and throw typed `DomainError` exceptions.

## Main boundaries

Identity and roles, topic proposals, thesis supervision, submissions and reviews, similarity, defense scheduling, committees, dossiers, grading, private messaging, notifications, and audit events. Google OAuth, SMTP, MinIO, and Socket.IO sit behind typed adapters. Similarity analysis runs in-process behind `SimilarityStrategy`.

- [High-level architecture](high-level.md)
- [Data model](data-model.md)
- [Database schema](database-schema.md)
- [Thesis workflow](thesis-workflow.md)
- [Real-time events](realtime.md)
- [File storage](file-storage.md)
- [PDF generation](pdf-generation.md)
