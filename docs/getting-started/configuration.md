# Configuration

Configure through a local `.env` (not committed) or the platform secret manager. Required variables throw at call time when missing. Source of truth: `src/core/config/app-config.ts` + `src/types/env.d.ts`. **No committed `.env.example`.**

## Core

| Variable | Purpose | Default / required |
|---|---|---|
| `DATABASE_URL` | PostgreSQL connection string | required |
| `APP_URL` | Public app URL; CORS origin; links | `http://localhost:3000` |
| `APP_INTERNAL_URL` | Events server → app session URL | `APP_URL` |
| `NODE_ENV` | Runtime mode | `development` |
| `AUTH_SECRET` | Auth.js secret + HMAC key for file grants | **required** |
| `AUTH_TRUST_HOST` | Trust Host header | `true` in Compose |

## Auth

| Variable | Purpose | Default |
|---|---|---|
| `GOOGLE_CLIENT_ID` / `GOOGLE_CLIENT_SECRET` | Google OAuth | unset → Google provider off |
| `ALLOWED_AUTH_DOMAINS` | CSV university domains for Google | `univ.edu,student.univ.edu` |
| `DEMO_AUTH_ENABLED` | Credentials demo provider | on unless `false` |

University-domain restriction applies to Google sign-in. Demo `credentials` provider uses bcrypt `hashedPassword` + `ACTIVE`; not a production bypass.

## Mail (SMTP, optional)

`SMTP_HOST`, `SMTP_PORT` (587; `secure` if 465), `SMTP_FROM` (`thesis@localhost`), `SMTP_USER`, `SMTP_PASSWORD`. No `SMTP_HOST` → mail no-op. `sendMail` never throws.

## Object storage (MinIO, required)

`MINIO_ENDPOINT`, `MINIO_REGION` (`us-east-1`), `MINIO_BUCKET`, `MINIO_ACCESS_KEY`, `MINIO_SECRET_KEY`. Single private bucket; `ensureBucket` creates if missing. No MinIO presigning; app-issued HMAC grants.

## Realtime events (optional)

`EVENTS_URL`, `EVENTS_INTERNAL_TOKEN`, `EVENTS_PORT` (3001), `NEXT_PUBLIC_EVENTS_URL`. Publishing no-op when unset. See [Real-time events](../architecture/realtime.md).

## Uploads

`MAX_UPLOAD_BYTES` (default 52,428,800 = 50 MiB).

## Rules

Never commit `.env` or production credentials. `AUTH_SECRET` + `EVENTS_INTERNAL_TOKEN` long random. Use synthetic data locally. Full env list in `src/types/env.d.ts`.
