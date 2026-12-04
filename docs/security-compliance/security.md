# Security

Current-state controls in this checkout. Honest gaps are listed at the end.

## Authentication

- Auth.js v5 `jwt` sessions; `AUTH_SECRET` required. Google OAuth only when credentialed; Google emails restricted to `ALLOWED_AUTH_DOMAINS` (exact or subdomain); `SUSPENDED` rejected; JWT role loading; inactive → empty roles/`unauthenticated`. Separate edge instance for middleware. **`@auth/prisma-adapter` is a dependency but not passed**; no `Account`/`Session` table use.
- Credentials **demo provider** (`DEMO_AUTH_ENABLED`, default on; bcrypt; `ACTIVE` only; password `demo123` in seed). Not a production domain bypass; disable in production.
- Registration confirmation email; 24h `VerificationToken`; `GET /api/auth/verify?token=`. Token deleted on use/expiry.
- `getSessionUser`, `requireUser`, `requireRole`. `isAdminOrSecretary`, `isCommittee`, `isCommitteePresident`, `hasRole`. `defaultHomePathForRoles`.

## Authorization

- **Middleware** on every route (except `_next/static`,`_next/image`,`favicon`,images): public `/sign-in`,`/api/auth/*`,`/api/reminders/dispatch`; else authenticated; `canAccessPath` role gate; unauth→`/sign-in?callbackUrl=`; forbidden→home. **`/api/*` returns true in `canAccessPath`; per-route authorization is mandatory.**
- **Server-side checks**: pages re-check session; `/accounts` re-checks staff; `/students` COORDINATOR+ADMIN; `/review` COORDINATOR; proposal `requireRole(STUDENT|ADMIN)` + coordinator-owned `decideProposalAtomic`; supervision `requireRole` + thesis-membership (`assertThesisMember`); submissions **owner-only upload**, supervisor-only lock, staff-only supersede; review **supervising-coordinator-only**; messaging **participant-only**; reminders staff/coordinator-scoped or `timingSafeEqual` internal token; API `requireUser`.
- **`src/core/events/authorization.ts`** re-checks realtime channel membership per subscription.

## Files

- Single private MinIO bucket; no public bucket. Server-generated keys `^[a-z0-9][a-z0-9/_.-]*$`, no `..`/`//`. Safe filenames. Content signature + MIME + extension + size. `nosniff`, `attachment`, `private,no-store`. `findFileAccessContext` + `authorizeFileAccess`. No file contents in logs. Orphan cleanup. See [File storage](../architecture/file-storage.md).
- Download grant: HMAC-SHA256 `key\nuserId\nexpires`, `timingSafeEqual`, 5-min TTL, bound to user id + key, + session + DB ownership.

## Input validation

Zod at boundaries (`parseInput`, `DomainError validation_failed`); multipart `Content-Length` cap + `MAX_UPLOAD_BYTES`; `formData` failure; `idSchema`. `DomainError` codes; no internal error leakage (`internal_error` generic).

## Events

`EVENTS_INTERNAL_TOKEN` Bearer + `timingSafeEqual`; validated channels/events; 64 KiB; session re-check; origin check; disconnect at expiry; publish never throws.

## Secrets & logging

`.env` ignored; required env throws; no `.env.example`; secret-scan + source-policy in Lefthook + CI (`scripts/validation/`). **Logger emits JSON ids/codes only, never file contents, tokens, or full records.** No telemetry of PII. `git push` never automatic.

## Audit events

`AuditEvent` (`actorId`,`action`,`targetType`,`targetId`,`metadata`,`createdAt`; restrict on actor). Emitted actions: `proposal.submitted`, `proposal.revised`, `proposal.decided`, `submission.version_uploaded`, `submission.lock`, `submission.supersede`, `review.created`, `similarity.completed`, `similarity.resolved`, `supervisor_report.submitted`, `account.updated`, `milestone.reminder_sent`. `proposal.decided` metadata `{actorId,decidedAt,reason,revision,result}`. Audit table is not exposed in UI. See [Data model](../architecture/data-model.md).

## Retention & privacy

See [Privacy](privacy.md). Retention/deletion policy is set with the institution; not hardcoded. Preserve audit/appeal records. Transport TLS at deployment; at-rest encryption at infra; private storage. No vulnerability exploit details in issues.

## Known current gaps (honest)

1. **`src/features/defense/actions.ts` and `src/features/grading/actions.ts` have no `requireUser`/`requireRole` inside actions.** They rely on middleware route protection. Server-action POSTs are not re-authorized in-handler. (`submitGradeAction`, `closeGradingSessionAction`, `createCommitteeAction`, `scheduleDefenseSlotAction`, etc.)
2. Grading `submitGradeAction` has **no committee-membership check**; `closeGradingSessionAction` has no president/role check; no `gradebook.*` realtime emission; minutes **buffer not stored**.
3. `deleteCommitteeAction`, `submitDossierAction`, `supersedeSubmissionAction` exported but **unused** (`supersedeSubmissionAction` is not surfaced in UI; it does enforce staff when called).
4. `closeGradingSessionAction` "PDF failure leaves CLOSED" semantics: grading state is committed before minutes; no rollback.
5. `storeAssignmentRecord` swallows storage errors; assignment PDF optional.
6. `@auth/prisma-adapter` unused; `Account`/`Session` tables unused.
7. No file-malware scanning; no rate limiting; no CSRF-specific hardening beyond NextAuth + middleware; `defense.slot.changed`/`gradebook.*` events catalogued but never emitted.
8. `DEMO_AUTH_ENABLED` default on; `/reports` placeholder; `GradingState.ARCHIVED` unused.
9. Grading `revalidatePath` calls use route-group-prefixed paths (`/(coordinator)/gradebook`, `/(student)/results`) rather than the public URLs; whether revalidation hits the served `/gradebook`,`/results` depends on Next's group resolution. Proposals/supervision revalidate real paths.
