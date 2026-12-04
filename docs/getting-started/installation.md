# Installation

## Prerequisites

Node.js 22, pnpm >= 10.12.1, Git, Docker + Docker Compose. `nix develop` provides the reproducible shell. `package.json` `engines`: `node >=22`, `pnpm >=10.12.1`; `packageManager pnpm@10.12.1`. `scripts` run via `direnv`/`.envrc` when available.

## JavaScript dependencies

```bash
pnpm install
```

## Database & object storage

**Option A — full stack:** `docker compose up -d` (PostgreSQL 16, MinIO, Mailpit, `db-init` applies schema + seed, `web`, `events`).

**Option B — services only:** start PostgreSQL + MinIO, then:

```bash
pnpm db:generate
pnpm db:push        # no committed migrations; prisma db push
pnpm db:seed        # optional demo data, password demo123
pnpm dev
pnpm events:build && pnpm events:start   # separate Socket.IO server on :3001
```

Schema is `prisma/schema.prisma`; there is no `prisma/migrations/`. `pnpm db:migrate` / `pnpm db:deploy` invoke `prisma migrate` but need a migration history.

## Environment

See [Configuration](configuration.md). Required at call time: `AUTH_SECRET`, `DATABASE_URL`, `MINIO_ENDPOINT`, `MINIO_BUCKET`, `MINIO_ACCESS_KEY`, `MINIO_SECRET_KEY`. Google optional; SMTP optional (no-op when `SMTP_HOST` unset); events optional (no-op). `NEXT_PUBLIC_EVENTS_URL` browser-facing (build-time). No committed `.env`; template not shipped.

## Documentation exporter (optional)

```bash
python3 -m pip install -r scripts/export/requirements-docs.txt
pnpm export:docs        # exports/documentation...
pnpm export:docs:pdf    # Typst PDF; `-- --typst-only`
```

## Quality gates

`pnpm format`, `format:check`, `lint`, `typecheck`, `test`, `test:e2e`, `build`. Lefthook `lefthook install`. See [Development](../development/index.md).
