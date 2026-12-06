# Validation & error handling

Zod 4 validates every boundary; typed `DomainError` exceptions map to HTTP status codes or uniform `ActionResult` payloads. Nothing trusts client input.

## `DomainError`

`DomainError(code, message)`. `DomainErrorCode`: `unauthenticated`, `forbidden`, `not_found`, `validation_failed`, `upload_too_large`, `unsupported_format`, `invalid_filename`, `invalid_transition`, `submission_locked`, `conflict`. `isDomainError`.

HTTP mapping (`errorResponse`): `unauthenticated -> 401`, `forbidden -> 403`, `not_found -> 404`, `validation_failed -> 400`, `upload_too_large -> 413`, `unsupported_format -> 415`, `invalid_filename -> 400`, `invalid_transition -> 409`, `submission_locked -> 409`, `conflict -> 409`, else `500`. Body `{error, code}`. Unknown errors log safely and return `"The request could not be completed."` + `internal_error`.

`ActionResult` (`runAction`): `{success:true,...}` | `{success:false,error,code}`. `ActionFailure.code` is `DomainErrorCode | "internal_error"`. `defense` and `grading` actions return `{success,...}` directly without `runAction`.

## `parseInput`

`parseInput(schema, input)` -> `z.output`; first Zod issue message becomes `DomainError("validation_failed", ...)`. `idSchema = z.string().trim().min(1).max(64)`.

## Feature schemas

- **identity**: `studentProfileSchema{name 2-80, studyGroup 2-32 regex}`, `coordinatorProfileSchema{name, researchAreas 3-300, quota int 5-7}`, `adminUpdateAccountSchema{userId, status, roles min1}`, `MIN/MAX_COORDINATOR_QUOTA=5/7`.
- **proposals**: `submitProposalSchema`, `reviseProposalSchema`, `decideProposalSchema`, `idSchema`. Reason >= 3 chars for edit requests and rejections.
- **supervision**: `createMilestoneSchema{title 3-120, description<=500, dueAt valid date}`, `milestoneIdInputSchema`, `DEFAULT_REMINDER_WINDOW_DAYS=7`.
- **submissions**: `uploadSchema{thesisId, submissionId?, title<=120, notes<=500, milestoneId?}`, `reasonSchema 10-500` (supersede). `validateUpload`, `assertContentMatchesFormat`, `MAX_UPLOAD_BYTES`, `MAX_FILE_NAME_LENGTH=255`.
- **review**: `reviewInputSchema`, `annotationSchema{chapter 1-80, page int<=10000, quote<=300, comment 1-800}`, `MAX_ANNOTATIONS=30`, `resolutionSchema`, `reportSummarySchema<=1000`, `REVIEW_DECISIONS`, `supervisorReportBlockers`.
- **messaging**: `sendSchema`, `validateMessage` (`MAX_MESSAGE_LENGTH=2000`, optional attachment), `idSchema`.
- **defense**: committee validation, `DEFENSE_SLOT_DURATION_MINUTES=20`, time `HH:MM`, dossier `feedback` required on return, `parseTimeToMinutes`.
- **grading**: `validateGradeValue 1-10`, `GRADE_MIN/MAX`, `criterion`, `weight`.
- **events**: `parseChannel`, `isRealtimeEvent`, `PublishRequest`, 64 KiB cap, `timingSafeEqual`.
- **upload transport**: `readUploadForm`, `MULTIPART_OVERHEAD_BYTES=1 MiB`, `Content-Length`, `formText`, `formFile`.
- **download**: `isSafeObjectKey`, `DownloadGrant`, `verifyDownloadGrant`, 300s TTL.
- **files**: `contentDispositionFor`, `authorizeFileAccess`.
- **mail/events auth**: `timingSafeEqual`, `EVENTS_INTERNAL_TOKEN`, `Bearer`.

## Cross-cutting & repository validators

Mutations call `revalidatePath` on live consolidated URLs (`/supervision`, `/students`, `/defense`, `/coordinator/schedule`, `/overview`) and client handlers call `router.refresh()`. Repository hygiene checks run under `scripts/validation/`:

- `validate_repository.py` — repository structure and forbidden files
- `validate_secrets.py` — secret-leak scanning
- `validate_source_policy.py` — bans `@ts-*`, `eslint-disable`, and disallowed comment markers
- `validate_boundary.py` — enforces `src/core` / `src/features` dependency boundaries
- `validate_size_cap.py` — enforces `<=300` lines/file, `<=50` lines/function, complexity, nesting, parameter caps
- `validate_doc_links.py` — verifies internal Markdown links across `README.md` and `docs/`
- `validate_commit_message.py` — enforces commit subject format and `<=80` character limit

See [Security](../security-compliance/security.md) for current authorization gaps in defense and grading actions.
