# Getting started overview

## Prerequisites

- Git, Node.js 22, pnpm >= 10.12.1 (`packageManager` pnpm@10.12.1)
- `nix develop` reproducible shell, or manual Node + Docker
- Docker + Docker Compose for PostgreSQL 16, MinIO, Mailpit

## Local services

| Service | Version | Purpose |
|---|---|---|
| PostgreSQL | 16 | Application database + workflow state |
| MinIO (S3-compatible) | current | Private bucket for uploads, reports, assignment PDFs |
| Mailpit | current | Development SMTP + inbox (`:1025`/`:8025`) |

Keep service data in local volumes. Never commit credentials or uploaded files.

## Environment configuration

`DATABASE_URL`, `APP_URL`, `AUTH_SECRET`, `AUTH_TRUST_HOST`, `ALLOWED_AUTH_DOMAINS`, `DEMO_AUTH_ENABLED`, `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`, `SMTP_HOST`, `SMTP_PORT`, `SMTP_FROM`, `SMTP_USER`, `SMTP_PASSWORD`, `MINIO_ENDPOINT`, `MINIO_REGION`, `MINIO_BUCKET`, `MINIO_ACCESS_KEY`, `MINIO_SECRET_KEY`, `MAX_UPLOAD_BYTES`, `EVENTS_URL`, `EVENTS_INTERNAL_TOKEN`, `EVENTS_PORT`, `APP_INTERNAL_URL`, `NEXT_PUBLIC_EVENTS_URL`, `APP_URL`. See [Configuration](configuration.md). There is no committed `.env.example`; typings in `src/types/env.d.ts`. Local `.env` ignored by Git; production secrets in a secret manager.

## First run

1. `nix develop` or install prerequisites.
2. `pnpm install`.
3. `docker compose up -d` (full stack incl. seed), **or** start services + `pnpm db:generate && pnpm db:push && pnpm db:seed`.
4. `pnpm dev` (+ `pnpm events:build && pnpm events:start`, unless using Compose events service).
5. Open `http://localhost:3000`. Demo sign-in `demo123`. Use synthetic data; never production.

See [Installation](installation.md) and [Quickstart](quickstart.md).
