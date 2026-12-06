# Development overview

## Working conventions

Strict TypeScript; Next.js 16 App Router patterns; domain validation at boundaries; typed adapters for external integrations; no duplicated authorization across pages and handlers; small composable modules (`<=300` lines per handwritten logic file, `<=50` lines per function). Local fonts live in `assets/fonts/` and load via `next/font/local`. Database changes go in `prisma/schema.prisma` and are applied with `prisma db push`; committed reviewed migrations are the target once a `prisma/migrations/` history exists. Never edit an applied migration; provide a data-migration path.

See [Project structure](project-structure.md), [Pages](pages.md) · [Component catalog](components.md), [Design](design.md), [Coding style](coding-style.md), [Validation](validation.md), [Testing](testing.md).

## Local workflow

1. `nix develop` or install Node 22 + pnpm; `pnpm install`.
2. `docker compose up -d` (PostgreSQL 16, MinIO, Mailpit, `db-init`, `web`, `events`); or run `pnpm db:generate && pnpm db:push && pnpm db:seed`.
3. `pnpm dev` (web `:3000`) + `pnpm events:build && pnpm events:start` (events `:3001`) when not using Compose.
4. Branch, implement, test; `pnpm format`, `pnpm lint`, `pnpm typecheck`, `pnpm test`, `pnpm build`. Run `lefthook install`.
5. Update docs when configuration, workflow states, data retention, operations, or security assumptions change. Do not document credentials or real user data.

## Tooling

- **Lefthook** (`lefthook.yml`): pre-commit `git diff --check`, repository + secret + source-policy + boundary + doc-link validation, Prettier, ESLint, typecheck; pre-push + Nix check + tests + build; `commit-msg` `validate_commit_message.py` (supported prefix, `<=80`-char subject, no body; co-author trailer allowed).
- **CI** `.github/workflows/quality.yml`; **Dependabot** `.github/dependabot.yml`.
- **Scripts**: `scripts/project/project-check.sh`, `scripts/validation/validate_{repository,secrets,source_policy,boundary,size_cap,doc_links,commit_message}.py`, `scripts/export/` (`export-screens-grid.mjs`, `export:docs`, `export:docs:pdf`, `export:code`, `export:prototype`).
- **Screenshots**: `node scripts/export/export-screens-grid.mjs --base-url http://localhost:3000` generates both `assets/screenshots/screens-grid-light.png` and `assets/screenshots/screens-grid-dark.png`.
- **Docs export**: `pnpm export:docs` / `pnpm export:docs:pdf` (Typst -> `out/`; `scripts/export/requirements-docs.txt`).

## Database

`pnpm db:generate`, `db:push`, `db:seed`, `db:migrate`, `db:deploy`, `db:studio`. Compose `db-init` runs `db:push --skip-generate && db:seed`. No migration history is committed.

See [Security & compliance](../security-compliance/index.md) and [Deployment](../deployment/docker-compose.md).
