# Getting started overview

Thesara runs locally via Docker Compose or a Nix / Node 22 + pnpm development shell. All four typography families (`Darker Grotesque`, `IBM Plex Sans`, `Red Hat Display`, `Space Grotesk`) are bundled locally in `assets/fonts/` and require no external font CDN.

## Prerequisites

- Git, Node.js 22, pnpm >= 10.12.1 (`packageManager: pnpm@10.12.1`)
- `nix develop` reproducible shell, or manual Node + Docker
- Docker + Docker Compose for PostgreSQL 16, MinIO, and Mailpit

## Local services

| Service | Version | Purpose |
|---|---|---|
| PostgreSQL | 16 | Application database and workflow state |
| MinIO (S3-compatible) | current | Private bucket for uploads, advisor reports, and assignment PDFs |
| Mailpit | current | Development SMTP relay and inbox (`:1025` / `:8025`) |

Keep service data in local volumes. Never commit credentials or uploaded files.

## Environment configuration

Key variables: `DATABASE_URL`, `APP_URL`, `AUTH_SECRET`, `AUTH_TRUST_HOST`, `ALLOWED_AUTH_DOMAINS`, `DEMO_AUTH_ENABLED`, `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`, `SMTP_HOST`, `SMTP_PORT`, `SMTP_FROM`, `SMTP_USER`, `SMTP_PASSWORD`, `MINIO_ENDPOINT`, `MINIO_REGION`, `MINIO_BUCKET`, `MINIO_ACCESS_KEY`, `MINIO_SECRET_KEY`, `MAX_UPLOAD_BYTES`, `EVENTS_URL`, `EVENTS_INTERNAL_TOKEN`, `EVENTS_PORT`, `APP_INTERNAL_URL`, `NEXT_PUBLIC_EVENTS_URL`. See [Configuration](configuration.md) and `.env.example`.

## First run

1. Run `nix develop` or install prerequisites.
2. Run `pnpm install`.
3. Start the full stack with `docker compose up -d`, or start infrastructure services and run `pnpm db:generate && pnpm db:push && pnpm db:seed`.
4. Run `pnpm dev` (plus `pnpm events:build && pnpm events:start` outside Compose).
5. Open `http://localhost:3000` and sign in with a seeded demo account (password `demo123`). Use synthetic data only.

See [Installation](installation.md) and [Quickstart](quickstart.md).
