# Validation & error handling

Zod 4 at every boundary; typed `DomainError`; uniform `ActionResult`. Nothing trusts client input.

## `DomainError`

`DomainError(code, message)`. `DomainErrorCode`: `unauthenticated`, `forbidden`, `not_found`, `validation_failed`, `upload_too_large`, `unsupported_format`, `invalid_filename`, `invalid_transition`, `submission_locked`, `conflict`. `isDomainError`.

HTTP mapping (`errorResponse`): `unauthenticated→401`, `forbidden→403`, `not_found→404`, `validation_failed→400`, `upload_too_large→413`, `unsupported_format→415`, `invalid_filename→400`, `invalid_transition→409`, `submission_locked→409`, `conflict→409`, else `500`. Body `{error, code}`. Unknown errors logged + `"The request could not be completed."` + `internal_error`.

`ActionResult` (`runAction`): `{success:true,...}` | `{success:false,error,code}`. `ActionFailure.code` `DomainErrorCode | "internal_error"`. Many `defense`/`grading` actions return `{success,...}` directly without `runAction`.

## `parseInput`

`parseInput(schema, input)` → `z.output`; first issue message → `DomainError("validation_failed", ...)`. `idSchema = z.string().trim().min(1).max(64)`. `safeParse`.

## Feature schemas

- **identity**: `studentProfileSchema{name 2-80, studyGroup 2-32 regex}`, `coordinatorProfileSchema{name,researchAreas 3-300,quota int 5-7}`, `adminUpdateAccountSchema{userId,status,roles min1}`, `MIN/MAX_COORDINATOR_QUOTA=5/7`.
- **proposals**: `submitProposalSchema`, `reviseProposalSchema`, `decideProposalSchema`, `idSchema`. Reason ≥3.
- **supervision**: `createMilestoneSchema{title 3-120,description≤500,dueAt valid date}`, `milestoneIdInputSchema`, `DEFAULT_REMINDER_WINDOW_DAYS=7`.
- **submissions**: `uploadSchema{thesisId,submissionId?,title≤120,notes≤500,milestoneId?}`, `reasonSchema 10-500` (supersede). `validateUpload`, `assertContentMatchesFormat`, `MAX_UPLOAD_BYTES`, `MAX_FILE_NAME_LENGTH=255`.
- **review**: `reviewInputSchema`, `annotationSchema{chapter 1-80,page int≤10000,quote≤300,comment 1-800}`, `MAX_ANNOTATIONS=30`, `resolutionSchema`, `reportSummarySchema≤1000`, `REVIEW_DECISIONS`, review readiness.
- **messaging**: `sendSchema`, `validateMessage` (`MAX_MESSAGE_LENGTH=2000`, attachment ok), `idSchema`.
- **defense**: committee validation, `DEFENSE_SLOT_DURATION_MINUTES=20`, time `HH:MM`, dossier `feedback` required, `parseTimeToMinutes`.
- **grading**: `validateGradeValue 1-10`, `GRADE_MIN/MAX`, `criterion`, `weight`.
- **events**: `parseChannel`, `isRealtimeEvent`, `PublishRequest`, 64KiB, `timingSafeEqual`.
- **upload transport**: `readUploadForm`, `MULTIPART_OVERHEAD_BYTES=1MiB`, `Content-Length`, `formText`,`formFile`.
- **download**: `isSafeObjectKey`, `DownloadGrant`, `verifyDownloadGrant`, 300s.
- **files**: `contentDispositionFor`, `authorizeFileAccess`.
- **mail/events auth**: `timingSafeEqual`, `EVENTS_INTERNAL_TOKEN`, `Bearer`.

## Cross-cutting

`revalidatePath` after mutations; `router.refresh`; `revalidatePath` group-prefixed in grading. `requireUser`→`unauthenticated`; `requireRole`→`forbidden`. **Defense/grading gaps** in [Security](../security-compliance/security.md).
