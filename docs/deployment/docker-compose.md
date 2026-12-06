# Docker Compose deployment

Thesara ships with `docker-compose.yml` and a multi-stage `Dockerfile` (image `thesis-coordinator:local`, Node 22). Terminate HTTPS upstream (reverse proxy) and route `/socket.io` (or `NEXT_PUBLIC_EVENTS_URL`) to `events:3001`.

## Services

- `postgres`: `postgres:16-alpine`, database `thesis`, user `app`, password `secret`, port `5432`, volume `postgres_data`, `pg_isready` healthcheck.
- `minio`: `cgr.dev/chainguard/minio:latest`, `server /data`, API `:9000`, console `:9001`, volume `minio_data`, credentials `minioadmin`/`minioadmin`.
- `mailpit`: `axllent/mailpit`, SMTP `:1025`, web inbox `:8025` (development mail).
- `db-init`: runs `pnpm db:push --skip-generate && pnpm db:seed`, `restart: no`, waits for healthy `postgres`.
- `web`: Thesara Next.js application on port `3000`, `restart: unless-stopped`, depends on `postgres` (healthy), `db-init`, `minio`, and `mailpit`. Sets `AUTH_TRUST_HOST=true`, `DEMO_AUTH_ENABLED=true`, `MAX_UPLOAD_BYTES=52428800`. Local web fonts from `assets/fonts/` are bundled into the image at build time.
- `events`: Socket.IO server (`pnpm events:start`) on port `3001`, healthcheck `GET /healthz`, `APP_INTERNAL_URL=http://web:3000`, `EVENTS_PORT=3001`, `EVENTS_INTERNAL_TOKEN`.

## Configuration

```env
DATABASE_URL=postgresql://app:secret@postgres:5432/thesis
APP_URL=http://localhost:3000
AUTH_SECRET=...32+ chars
AUTH_TRUST_HOST=true
ALLOWED_AUTH_DOMAINS=univ.edu,student.univ.edu
DEMO_AUTH_ENABLED=true
GOOGLE_CLIENT_ID=
GOOGLE_CLIENT_SECRET=
SMTP_HOST=mailpit
SMTP_PORT=1025
SMTP_FROM=thesis@univ.edu
MINIO_ENDPOINT=http://minio:9000
MINIO_REGION=us-east-1
MINIO_BUCKET=thesis-private
MINIO_ACCESS_KEY=minioadmin
MINIO_SECRET_KEY=minioadmin
MAX_UPLOAD_BYTES=52428800
EVENTS_URL=http://events:3001
EVENTS_INTERNAL_TOKEN=...
APP_INTERNAL_URL=http://web:3000
```

## Running

```bash
docker compose up -d
docker compose logs -f web
docker compose exec web pnpm db:push
```

**Seeded demo accounts** (password `demo123`, when `DEMO_AUTH_ENABLED=true`): sign-in quick-fills (`DEMO_ACCOUNTS`) cover `student@student.univ.edu`, `coordinator@univ.edu`, `president@univ.edu`, and `admin@univ.edu`; `prisma/seed.mjs` also seeds `liam@student.univ.edu` (active `IN_PROGRESS` thesis with milestones), `hana@student.univ.edu`, `turing@univ.edu`, and `sarah@univ.edu`. Never use production data in local Compose volumes, and disable `DEMO_AUTH_ENABLED` in production.
