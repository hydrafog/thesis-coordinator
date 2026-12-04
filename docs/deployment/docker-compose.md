# Docker Compose deployment

`docker-compose.yml`. Multi-stage `Dockerfile`, image `thesis-coordinator:local`, Node 22. **No Cloudflare Tunnel service** is committed; `docs` previously mentioned it — terminate HTTPS upstream and route `/socket.io` (or `NEXT_PUBLIC_EVENTS_URL`) to `events:3001`.

## Services

- `postgres`: `postgres:16-alpine`, db `thesis`, user `app`, `secret`, `5432`, volume `postgres_data`, `pg_isready` healthcheck.
- `minio`: `cgr.dev/chainguard/minio:latest`, `server /data`, console `:9001`, `9000`, volume `minio_data`, `minioadmin/minioadmin`.
- `mailpit`: `axllent/mailpit`, SMTP `:1025`, UI `:8025` (development mail).
- `db-init`: same image, `pnpm db:push --skip-generate && pnpm db:seed`, `restart:no`, depends `postgres` healthy. Sets `DATABASE_URL`.
- `web`: port `3000`, `restart: unless-stopped`, depends `postgres` healthy + `db-init` complete + `minio` + `mailpit`. `AUTH_TRUST_HOST=true`, `DEMO_AUTH_ENABLED=true`, `MAX_UPLOAD_BYTES=52428800`.
- `events`: same image `pnpm events:start`, port `3001`, healthcheck `GET /healthz`, `APP_INTERNAL_URL=http://web:3000`, `EVENTS_PORT=3001`, `EVENTS_INTERNAL_TOKEN`, depends `postgres` + `db-init`.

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
docker compose exec web pnpm db:push   # schema; no committed migrations
```

**Demo accounts** (password `demo123`, when `DEMO_AUTH_ENABLED=true`). Sign-in quick-fills (`DEMO_ACCOUNTS`): `student@student.univ.edu`, `coordinator@univ.edu`, `president@univ.edu`, `admin@univ.edu`. Seeded by `prisma db:seed`, all password `demo123`: `student@student.univ.edu`, `liam@student.univ.edu`, `hana@student.univ.edu`, `coordinator@univ.edu`, `turing@univ.edu`, `sarah@univ.edu`, `president@univ.edu`, `admin@univ.edu`, plus a sample `IN_PROGRESS` thesis for `liam`. Never use production data. Never commit `.env`.
