# High-level architecture

Next.js 16 App Router is the thin route layer. Feature modules contain use-case logic, domain rules, repositories, and presentation components. Shared infrastructure lives under `src/core`. PostgreSQL stores workflow state, MinIO stores private files, Socket.IO provides authorized live updates, and SMTP sends notifications. No background workers run.

Server actions and route handlers validate input and (for most features) role permissions, commit database changes in transactions, then emit events and send mail. Events are published only after the triggering transaction commits; publishing never throws. Not every action re-authorizes inside the handler — see [Security](../security-compliance/security.md).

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

- **`web`** — Next.js app on port 3000 (`pnpm dev` / `pnpm start`).
- **`events`** — separate Socket.IO server on port 3001 (`pnpm events:start`, compiled by `pnpm events:build` into `dist/events`; `tsconfig.events.json`; relative imports required in that subtree).
- **Infrastructure** — PostgreSQL 16, MinIO, optional SMTP relay, optional Mailpit in development, optional external scheduler calling `POST /api/reminders/dispatch`.

## Authentication

Auth.js v5. Two providers: Google OAuth (when `GOOGLE_CLIENT_ID` + `GOOGLE_CLIENT_SECRET` are set; email must match `ALLOWED_AUTH_DOMAINS`, default `univ.edu`, `student.univ.edu`) and a `Credentials` "Demonstration account" provider (bcrypt `hashedPassword`, active accounts; enabled unless `DEMO_AUTH_ENABLED=false`). Sessions are `jwt`. A separate edge-safe instance backs `src/middleware.ts`. `@auth/prisma-adapter` is a dependency but no adapter is passed; `Account`/`Session` tables exist in Prisma but are not read. First Google sign-in creates an `ACTIVE` user, infers an initial role from the email, and sends a registration confirmation (24h token at `/api/auth/verify`).

## File downloads

MinIO is not reachable from browsers. Downloads stream through `GET /api/files/[...key]`, which requires a session, an app-issued HMAC-SHA256 grant bound to key + user + 5-minute expiry, and a database ownership check. It is **not** a MinIO presigned URL.

## External connections

Google OAuth (optional) authenticates university accounts; SMTP sends lifecycle notifications; Socket.IO pushes live updates over WebSocket; MinIO stores private objects. Similarity analysis is fully in-process (no external provider).
