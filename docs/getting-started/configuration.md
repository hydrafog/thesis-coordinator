# Configuration

Configure Thesara through a local `.env` / `.env.local` (ignored by Git; see `.env.example`) or a platform secret manager. Required variables throw at call time when missing. Source of truth: `src/core/config/app-config.ts` and `src/types/env.d.ts`.

## Core

| Variable | Purpose | Default / required |
|---|---|---|
| `DATABASE_URL` | PostgreSQL connection string | required |
| `APP_URL` | Public app URL, CORS origin, and email links | `http://localhost:3000` |
| `APP_INTERNAL_URL` | Events server -> app session endpoint URL | `APP_URL` |
| `NODE_ENV` | Runtime mode | `development` |
| `AUTH_SECRET` | Auth.js session secret and HMAC key for file download grants | **required** |
| `AUTH_TRUST_HOST` | Trust forwarded `Host` header | `true` in Compose |

## Auth

| Variable | Purpose | Default |
|---|---|---|
| `GOOGLE_CLIENT_ID` / `GOOGLE_CLIENT_SECRET` | Google Workspace OAuth | unset -> Google provider disabled |
| `ALLOWED_AUTH_DOMAINS` | CSV university domains allowed for Google OAuth | `univ.edu,student.univ.edu` |
| `DEMO_AUTH_ENABLED` | Local credentials demo provider | enabled unless `"false"` |

University-domain enforcement applies to Google sign-in. The local credentials provider checks bcrypt `hashedPassword` and `ACTIVE` status; disable it in production (`DEMO_AUTH_ENABLED=false`).

## Mail (SMTP, optional)

`SMTP_HOST`, `SMTP_PORT` (`587`; `secure` when `465`), `SMTP_FROM` (`thesis@localhost`), `SMTP_USER`, `SMTP_PASSWORD`. When `SMTP_HOST` is unset, `sendMail` is a no-op and never throws.

## Object storage (MinIO, required for uploads)

`MINIO_ENDPOINT`, `MINIO_REGION` (`us-east-1`), `MINIO_BUCKET`, `MINIO_ACCESS_KEY`, `MINIO_SECRET_KEY`. Single private bucket; downloads stream through `/api/files/[...key]` with HMAC-SHA256 grants.

## Realtime events (optional)

`EVENTS_URL`, `EVENTS_INTERNAL_TOKEN`, `EVENTS_PORT` (`3001`), `NEXT_PUBLIC_EVENTS_URL`. Publishing degrades cleanly when unset. See [Real-time events](../architecture/realtime.md).

## Uploads

`MAX_UPLOAD_BYTES` (default `52428800` = 50 MiB).

## Rules

Never commit `.env`, `.env.local`, or production secrets. Generate strong random values for `AUTH_SECRET` and `EVENTS_INTERNAL_TOKEN`. Full environment typings live in `src/types/env.d.ts`.
