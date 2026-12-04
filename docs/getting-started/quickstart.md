# Quickstart

1. `nix develop`, or install Node 22 + pnpm + Docker.
2. `pnpm install`.
3. `docker compose up -d`.

The Compose stack starts PostgreSQL 16, MinIO, Mailpit, a `db-init` one-shot (`prisma db push` + seed), the Next.js `web` service on `http://localhost:3000`, and the Socket.IO `events` service on `:3001`. Open `http://localhost:3000`, sign in with a demo account (password `demo123`, e.g. `student@student.univ.edu` / `coordinator@univ.edu` / `president@univ.edu` / `admin@univ.edu`). Mailpit inbox at `http://localhost:8025`. MinIO console `:9001`.

**Without Compose:** `docker compose up -d postgres minio mailpit`, then `pnpm db:generate && pnpm db:push && pnpm db:seed`, `pnpm dev`, `pnpm events:build && pnpm events:start`. Set required env (see [Configuration](configuration.md)).

Use development-only accounts and synthetic data; never production data. See [Installation](installation.md) and [Docker Compose](../deployment/docker-compose.md).
