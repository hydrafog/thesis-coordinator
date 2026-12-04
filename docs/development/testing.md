# Testing

**Vitest** unit tests in `tests/`, run `pnpm test` (`vitest run --passWithNoTests tests`), watch `pnpm test:watch`. **Playwright** e2e `pnpm test:e2e` (`@playwright/test`); no e2e specs are committed in `tests/`. Quality gates: `pnpm lint`, `pnpm typecheck`, `pnpm format:check`, `pnpm build`. Lefthook pre-commit + pre-push (`lefthook.yml`).

## Strategy

Domain rules are pure and unit-tested; repositories and external adapters (MinIO, Prisma, Socket.IO, SMTP) need integration tests against Compose services; critical journeys need e2e. Priority: role boundaries, quota-safe approval, oversize rejection, signed file auth, conflict-free scheduling, final locking, grading finalization, university-domain auth.

## Current coverage

19 unit test files (no Prisma/MinIO/Socket.IO/SMTP/PDF integration, no e2e):

- core: `auth/domain`, `events/channels`, `mail/templates`, `pdf/assignment`, `storage/signed-url`, `ui/appearance`
- defense: `defense-slot`, `dossier`
- grading: `grading-session`
- identity: `profile`
- messaging: `message`
- proposals: `proposal-state`
- review: `review-rules`, `similarity`
- submissions: `file-access`, `submission-state`, `upload-policy`, `upload-service`
- supervision: `milestone`

These are pure-domain / mocked-service tests. Database transactions, real object storage, realtime delivery, email delivery, and PDF text extraction are not covered. Treat untested areas as unverified.
