# Security

Current-state security controls in Thesara, followed by explicit known gaps.

## Authentication

- Auth.js v5 `jwt` sessions requiring `AUTH_SECRET`. Google Workspace OAuth activates when `GOOGLE_CLIENT_ID` and `GOOGLE_CLIENT_SECRET` are set, restricting addresses to `ALLOWED_AUTH_DOMAINS` (exact or subdomain match). `SUSPENDED` accounts are rejected; inactive accounts resolve to empty roles (`unauthenticated`). A separate edge-safe Auth.js instance backs `src/middleware.ts`.
- Credentials demo provider (`DEMO_AUTH_ENABLED`, bcrypt `hashedPassword`, `ACTIVE` accounts only, seeded password `demo123`). Disable in production (`DEMO_AUTH_ENABLED=false`).
- Registration confirmation email with 24-hour `VerificationToken` verified at `GET /api/auth/verify?token=` and deleted on use or expiry.
- Helpers: `getSessionUser`, `requireUser`, `requireRole`, `isAdminOrSecretary`, `isCommittee`, `isCommitteePresident`, `hasRole`, `defaultHomePathForRoles`.

## Authorization

- **Middleware (`src/middleware.ts`)** guards every route except `_next/static`, `_next/image`, `favicon`, and static images:
  - Public: `/sign-in`, `/api/auth/*`, `/api/reminders/dispatch`.
  - Authenticated all-role routes: `/`, `/onboarding`, `/overview`.
  - Student routes (`/proposals`, `/supervision`, `/defense`, `/messages`): `STUDENT`, `COORDINATOR`, `ADMINISTRATOR`, `SECRETARY`.
  - Advisor routes (`/students`, `/coordinator/messages`): `COORDINATOR`, `ADMINISTRATOR`, `SECRETARY`.
  - Defense & Grading route (`/coordinator/schedule`): `COORDINATOR`, `COMMITTEE_MEMBER`, `COMMITTEE_PRESIDENT`, `ADMINISTRATOR`, `SECRETARY`.
  - Staff routes (`/accounts`, `/committees`, `/dossiers`, `/reports`, `/admin/*`): `ADMINISTRATOR`, `SECRETARY`.
  - Unauthenticated requests redirect to `/sign-in?callbackUrl=...`; unauthorized roles redirect to `defaultHomePathForRoles`.
  - `/api/*` passes `canAccessPath` and enforces per-route authorization inside each route handler.
- **Server-side checks**: `/accounts` re-checks staff; `/students` re-checks `COORDINATOR` or `ADMINISTRATOR`; proposal actions enforce `STUDENT`/`ADMIN` or advisor-owned `decideProposalAtomic`; supervision actions enforce thesis membership (`assertThesisMember`); submissions enforce owner-only upload, supervising-advisor lock, and staff-only supersede; review actions enforce supervising advisor only; messaging enforces `ConversationParticipant` membership only; reminders require `timingSafeEqual` `Bearer EVENTS_INTERNAL_TOKEN` or staff/advisor session.
- **Realtime (`src/core/events/authorization.ts`)**: re-checks PostgreSQL channel membership on every `subscribe`.

## Files and input validation

- Single private MinIO bucket (`MINIO_BUCKET`); server-generated object keys (`^[a-z0-9][a-z0-9/_.-]*$`, no `..`/`//`), filename validation, MIME + extension + binary signature checks, `MAX_UPLOAD_BYTES` cap, `Content-Length` pre-check, `Content-Disposition: attachment`, `Cache-Control: private, no-store`, and `X-Content-Type-Options: nosniff`.
- Download grants use HMAC-SHA256 over `key\nuserId\nexpires` (`timingSafeEqual`, 5-minute TTL) plus active session and `findFileAccessContext` ownership verification.
- Zod validates every boundary via `parseInput`; `DomainError` maps cleanly without leaking internal errors.

## Events, secrets, and audit trail

- Internal event publishing requires `Bearer EVENTS_INTERNAL_TOKEN` (`timingSafeEqual`, 64 KiB body cap, exact `APP_URL` origin check, session expiry disconnect).
- `.env` and `.env.local` are Git-ignored; Lefthook and CI run `validate_secrets.py`, `validate_source_policy.py`, and `validate_boundary.py`. Structured JSON logging records identifiers and error codes only — never file bytes, tokens, or full personal records.
- `AuditEvent` records `proposal.submitted`, `proposal.revised`, `proposal.decided`, `submission.version_uploaded`, `submission.lock`, `submission.supersede`, `review.created`, `similarity.completed`, `similarity.resolved`, `supervisor_report.submitted`, `account.updated`, and `milestone.reminder_sent`, surfaced to staff on `/reports`.

## Known current gaps

1. **`src/features/defense/actions.ts` and `src/features/grading/actions.ts` do not call `requireUser`/`requireRole` inside the server action handlers**; they rely on middleware route gating.
2. `submitGradeAction` does not verify committee membership in-handler; `closeGradingSessionAction` does not restrict closing to `COMMITTEE_PRESIDENT`; `gradebook.*` and `defense.slot.changed` realtime events are not emitted; defense minutes bytes are not stored in MinIO.
3. `deleteCommitteeAction`, `submitDossierAction`, and `supersedeSubmissionAction` are exported without UI wiring (`supersedeSubmissionAction` enforces staff authorization when called).
4. `closeGradingSessionAction` commits `CLOSED` before generating minutes without transactional rollback if minutes generation fails.
5. `storeAssignmentRecord` logs and swallows object-storage errors so proposal approval still commits.
6. `@auth/prisma-adapter`, `Account`, and `Session` tables are unused under JWT sessions.
7. No malware scanner, rate limiter, or custom CSRF layer beyond Auth.js and Next.js Server Actions is configured; `DEMO_AUTH_ENABLED` defaults on unless explicitly set to `"false"`; `GradingState.ARCHIVED` is unused.
