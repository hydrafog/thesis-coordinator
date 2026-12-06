# High-level architecture

Next.js 16 App Router provides the route layer for Thesara across four route groups: `(auth)`, `(student)` (`/supervision`, `/proposals`, `/messages`, `/defense`), `(coordinator)` (`/overview`, `/students`, `/coordinator/messages`, `/coordinator/schedule`), and `(admin)` (`/accounts`, `/committees`, `/admin/schedule`, `/dossiers`, `/reports`). Feature modules hold domain rules, repositories, presentation components, and server actions. Shared infrastructure and UI primitives live under `src/core`. Local `.woff2` font files bundle from `assets/fonts/` via `next/font/local` with zero runtime font requests.

Server actions and route handlers validate input and (for most slices) role permissions, commit database changes inside Prisma transactions, then emit Socket.IO events and send SMTP mail. Events publish after commit and never throw. Not every action re-authorizes inside the handler — see [Security](../security-compliance/security.md).

## Container diagram

```mermaid
flowchart TB
    subgraph Client
        B[Browser]
    end
    subgraph Application
        NEXT[Next.js app<br/>route handlers + server actions<br/>React Server Components]
        SOCK[Socket.IO events server<br/>port 3001]
    end
    subgraph Data
        PG[(PostgreSQL 16)]
        MIO[(MinIO private bucket)]
    end
    subgraph External
        GOOG[Google OAuth<br/>optional]
        MAIL[SMTP relay<br/>optional]
    end

    B --> NEXT
    B <--> SOCK
    NEXT --> PG
    NEXT --> MIO
    NEXT --> GOOG
    NEXT --> MAIL
    SOCK -->|session + role check| NEXT
    SOCK --> PG
```

## Processes

- **`web`** — Next.js application on port 3000 (`pnpm dev` / `pnpm start`).
- **`events`** — standalone Socket.IO server on port 3001 (`pnpm events:start`, compiled by `pnpm events:build` into `dist/events` using `tsconfig.events.json`).
- **Infrastructure** — PostgreSQL 16, MinIO, optional SMTP relay (or Mailpit in development), and optional external scheduler posting to `POST /api/reminders/dispatch`.

## Authentication

Auth.js v5 provides Google Workspace OAuth (when `GOOGLE_CLIENT_ID` and `GOOGLE_CLIENT_SECRET` are set; email domain checked against `ALLOWED_AUTH_DOMAINS`, default `univ.edu,student.univ.edu`) and an optional `Credentials` demonstration provider (`bcrypt` `hashedPassword`, active accounts, controlled by `DEMO_AUTH_ENABLED`). Sessions use signed `jwt` cookies; a separate edge-safe Auth.js instance backs `src/middleware.ts`. First Google sign-in creates an `ACTIVE` user, infers an initial role from the email domain, and sends a 24-hour `/api/auth/verify` confirmation link.

## File downloads

MinIO is never exposed directly to browsers. Downloads stream through `GET /api/files/[...key]`, requiring an authenticated session, an app-issued HMAC-SHA256 grant bound to `(key, userId, expires)` (5-minute TTL), and a database ownership check.

## External connections

Google OAuth (optional) authenticates institutional accounts; SMTP delivers plain-text lifecycle emails; Socket.IO pushes live updates; MinIO stores private objects; optional DiceBear Thumbs SVGs render squircle avatars seeded only with display name (with client initials fallback). Similarity checking and fonts are 100% local.
