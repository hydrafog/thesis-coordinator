# Architecture

## System overview

A role-aware Next.js 16 application. The web layer renders React Server Components, serves route handlers and server actions, validates input, and enforces session and role checks. PostgreSQL stores all workflow state and audit metadata; a private MinIO bucket stores binary files; a separate Socket.IO server pushes live updates; SMTP sends notifications.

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

There is **no background-job queue or worker**. Notifications, similarity checks, PDF generation, and event publishing all run inline in server actions and route handlers. The only extra processes are the Socket.IO events server and the optional `POST /api/reminders/dispatch` reminder trigger, which an external scheduler may call.

## Layers

- `src/app` — thin App Router routes. Server Components fetch data; role-aware layouts wrap route groups; API route handlers under `src/app/api`.
- `src/features/<feature>` — one folder per capability with `domain/` (pure rules, Zod schemas, invariants), `data/` (Prisma repositories), `service/` (orchestration where present), `presentation/` (React components), `actions.ts` (server actions), `index.ts`.
- `src/core` — shared infrastructure independent of features: `auth`, `config`, `db`, `documents`, `errors`, `events`, `logging`, `mail`, `pdf`, `storage`, `ui`.
- `src/lib` — edge utilities (`utils/date`, `utils/format`, `validation/schemas`).
- `src/styles` — modular custom CSS design system.
- `src/middleware.ts` — edge authentication + role gating for every route.

See [Project structure](../development/project-structure.md) and the exhaustive [page and component map](../development/pages.md).

## Design principles

- Model the thesis lifecycle explicitly in database state rather than inferring it.
- Enforce authorization server-side for every read and mutation (see [Security](../security-compliance/security.md) for exactly which layers do this and current gaps).
- Keep binary content out of PostgreSQL; store ownership, versions, checksums, and access metadata in the database.
- Commit state transactions first, then emit events and send notifications; event publishing never throws and degrades to no-op.
- Validate all input with Zod at boundaries and throw typed `DomainError`s mapped to HTTP status or `{success:false}` action results.

## Main boundaries

Identity and roles, topic proposals, thesis supervision, submissions and reviews, similarity, defense scheduling, committees, dossiers, grading, private messaging, notifications, and audit events. Google OAuth, SMTP, MinIO, and the events server sit behind adapters. Similarity analysis is in-process behind a `SimilarityStrategy` interface.

- [High-level architecture](high-level.md)
- [Data model](data-model.md)
- [Database schema](database-schema.md)
- [Thesis workflow](thesis-workflow.md)
- [Real-time events](realtime.md)
- [File storage](file-storage.md)
- [PDF generation](pdf-generation.md)
