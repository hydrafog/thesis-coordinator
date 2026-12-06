# Installation

## Prerequisites

Node.js 22, pnpm >= 10.12.1, Git, and Docker + Docker Compose. `nix develop` provides a reproducible development shell (`flake.nix`, `.envrc`). Local web fonts are committed in [`assets/fonts/`](../../assets/fonts/) and bundled automatically by `next/font/local` during build.

## JavaScript dependencies

```bash
pnpm install
```

## Database and object storage

**Option A — full stack:**

```bash
docker compose up -d
```

Starts PostgreSQL 16, MinIO, Mailpit, `db-init` (`prisma db push` + seed), the Thesara `web` app on `:3000`, and the Socket.IO `events` server on `:3001`.

**Option B — services only:** start PostgreSQL and MinIO, then run:

```bash
pnpm db:generate
pnpm db:push        # applies prisma/schema.prisma directly
pnpm db:seed        # seeds demo accounts and sample thesis (password: demo123)
pnpm dev
pnpm events:build && pnpm events:start   # Socket.IO server on :3001
```

Schema source is `prisma/schema.prisma`; no `prisma/migrations/` directory is committed.

## Environment

See [Configuration](configuration.md) and `.env.example`. Required at call time: `AUTH_SECRET`, `DATABASE_URL`, `MINIO_ENDPOINT`, `MINIO_BUCKET`, `MINIO_ACCESS_KEY`, `MINIO_SECRET_KEY`. Google OAuth, SMTP (`SMTP_HOST`), and Socket.IO events are optional and degrade cleanly when unset.

## Documentation and screenshot exporters (optional)

```bash
python3 -m pip install -r scripts/export/requirements-docs.txt
pnpm export:docs        # out/documentation...
pnpm export:docs:pdf    # Typst PDF
node scripts/export/export-screens-grid.mjs --base-url http://localhost:3000
```

## Quality gates

`pnpm format`, `pnpm format:check`, `pnpm lint`, `pnpm typecheck`, `pnpm test`, `pnpm build`. Install hooks with `lefthook install`. See [Development](../development/index.md).
