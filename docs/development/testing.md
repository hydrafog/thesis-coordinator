# Testing

**Vitest** unit tests live in `tests/`, executed via `pnpm test` (`vitest run --passWithNoTests tests`) and `pnpm test:watch`. **Playwright** (`@playwright/test`) powers browser smoke checks and the screenshot grid exporter (`scripts/export/export-screens-grid.mjs`); no standalone e2e spec suite is committed in `tests/`. Quality gates: `pnpm lint`, `pnpm typecheck`, `pnpm format:check`, `pnpm build`, and `scripts/validation/validate_*.py`. Lefthook runs pre-commit and pre-push checks (`lefthook.yml`).

## Strategy

Domain rules are pure and unit-tested; repositories and external adapters (MinIO, Prisma, Socket.IO, SMTP) require integration tests against Compose services; critical user journeys require browser e2e verification. Priority invariants: consolidated route role boundaries (`/supervision`, `/students`, `/defense`, `/coordinator/schedule`), quota-safe approval, oversize upload rejection, signed file authorization, conflict-free 20-minute scheduling, final submission locking, grading finalization, and university-domain authentication.

## Current coverage

21 unit test files (104 passing tests; pure-domain and mocked-service tests without live Prisma/MinIO/Socket.IO/SMTP integration):

- **core**: `auth/domain` (consolidated home paths and `canAccessPath`), `events/channels`, `mail/templates` (Thesara templates), `pdf/assignment`, `storage/signed-url`, `ui/appearance` (`thesara.appearance.v2`, `themeMode`, `textSize`, `zoom`)
- **defense**: `defense-slot`, `dossier`
- **grading**: `grading-session`
- **identity**: `profile`, `role`
- **messaging**: `message`
- **proposals**: `proposal-state`
- **review**: `review-rules`, `similarity`
- **submissions**: `file-access`, `submission-state`, `upload-policy`, `upload-service`
- **supervision**: `milestone`

Database transactions, object storage streaming, realtime socket delivery, email delivery, and PDF text extraction are verified against running local services rather than unit tests. Treat untested integration paths as unverified until exercised in a running environment.
