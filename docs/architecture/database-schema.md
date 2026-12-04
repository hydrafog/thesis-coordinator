# Database schema

The complete schema lives in [`prisma/schema.prisma`](../../prisma/schema.prisma) (PostgreSQL, Prisma 6, `prisma-client-js`). There is **no committed `prisma/migrations/` directory**; `prisma/` contains `schema.prisma` and `seed.mjs`. Schema is applied with `prisma db push` (`pnpm db:push`, and Compose `db-init`); `pnpm db:migrate` / `pnpm db:deploy` invoke `prisma migrate dev` / `prisma migrate deploy` but there is no migration history yet. The Prisma client is generated with `pnpm db:generate`. Seed data: `pnpm db:seed` (`prisma/seed.mjs`, demo accounts + sample thesis, password `demo123`).

Every model uses `id String @id @default(cuid())`. Cascade notes below name `onDelete` where set.

## Enums

- `UserRole`: `STUDENT`, `COORDINATOR`, `COMMITTEE_MEMBER`, `COMMITTEE_PRESIDENT`, `ADMINISTRATOR`, `SECRETARY`
- `AccountStatus`: `ACTIVE`, `INACTIVE`, `SUSPENDED`
- `ThesisStatus`: `PROPOSED`, `IN_PROGRESS`, `SUBMITTED`, `DEFENDED`, `ARCHIVED`
- `ProposalState`: `DRAFT`, `SUBMITTED`, `CHANGES_REQUESTED`, `APPROVED`, `REJECTED`
- `MilestoneState`: `PENDING`, `COMPLETED`
- `ReviewDecision`: `CHANGES_REQUESTED`, `APPROVED`, `REJECTED`
- `SimilarityState`: `PENDING`, `COMPLETED`, `FAILED`
- `SimilarityResolution`: `ACCEPTED`, `REJECTED`
- `SubmissionState`: `OPEN`, `LOCKED`, `SUPERSEDED`
- `DossierState`: `DRAFT`, `SUBMITTED`, `VERIFIED`, `RETURNED`
- `DossierItemType`: `FINAL_THESIS`, `COORDINATOR_REPORT`, `SIMILARITY_REPORT`, `APPROVAL_RECORD`, `INSTITUTIONAL_DOC`
- `ItemStatus`: `PENDING`, `COMPLETE`
- `SlotStatus`: `DRAFT`, `SCHEDULED`, `COMPLETED`, `CANCELLED`
- `CommitteeMemberRole`: `PRESIDENT`, `MEMBER`
- `GradingState`: `OPEN`, `CLOSED`, `ARCHIVED` (app sets only `OPEN`/`CLOSED`)
- `MinutesStatus`: `DRAFT`, `FINALIZED` (app sets `FINALIZED`)

## Identity

- `Account` (`userId`, `type`, `provider`, `providerAccountId`, tokens, `@@unique([provider, providerAccountId])`, `@@index([userId])`, `userId→User` cascade). **Unused** with JWT sessions.
- `Session` (`sessionToken` unique, `userId`, `expires`, `@@index([userId])`, cascade). **Unused** with JWT sessions.
- `VerificationToken` (`identifier`, `token` unique, `expires`, `@@unique([identifier, token])`). Email confirmation; 24h TTL.
- `User`: `name?`, `email` **unique**, `emailVerified?`, `image?`, `hashedPassword?`, `status AccountStatus=ACTIVE`, `createdAt`, `updatedAt`; relations to profiles, roles, committee membership, messages, participants, audit events. (No `institutionalEmail`.)
- `RoleAssignment`: `userId`, `role`, `createdAt`, `@@unique([userId, role])`, `@@index([userId])`, `userId→User` cascade. (No separate `Role` table.)
- `StudentProfile`: `userId` unique, `studyGroup`, `createdAt`, `updatedAt`, `userId→User` cascade, `theses`.
- `CoordinatorProfile`: `userId` unique, `researchAreas`, `quota=6`, `acceptedCount=0`, `createdAt`, `updatedAt`, `userId→User` cascade, `theses`. (App constrains quota 5–7.)

## Thesis and proposals

- `Thesis`: `studentId` (`→StudentProfile`, **restrict**), `coordinatorId?` (`→CoordinatorProfile`, **setNull**), `title`, `description?`, `status ThesisStatus=PROPOSED`, `createdAt`, `updatedAt`, `@@index([studentId])`, `@@index([coordinatorId])`. Relations: proposals, milestones, submissions, defenseFile, defenseSlot, conversation, supervisorReport.
- `Proposal`: `thesisId` (cascade), `title`, `description?`, `objectives?`, `technologies?`, `state ProposalState=DRAFT`, `revision=1`, `createdAt`, `updatedAt`, `@@unique([thesisId, revision])`, `@@index([thesisId])`. No keyword or supervisor-preference field. Milestones may reference it.
- `Milestone`: `thesisId` (cascade), `proposalId?` (`→Proposal`, **setNull**), `title`, `description?`, `dueAt`, `completedAt?`, `state MilestoneState=PENDING`, `createdAt`, `updatedAt`, `@@index([thesisId])`. (`proposalId` optional; `thesisId` required.)

## Submissions, review, similarity

- `Submission`: `thesisId` (cascade), `milestoneId?` (`→Milestone`, **setNull**), `title`, `notes?`, `state SubmissionState=OPEN`, `lockedAt?`, `createdAt`, `updatedAt`, `@@index([thesisId])`, `@@index([milestoneId])`. File versions, reviews, similarity report.
- `FileVersion`: `submissionId` (cascade), `version`, `uploadedById`, `fileName`, `fileKey` **unique**, `fileSize`, `mimeType`, `checksum`, `extractedText?`, `createdAt`, `@@unique([submissionId, version])`, `@@index([submissionId])`. **`uploadedById` has no FK.**
- `Review`: `submissionId` (cascade), `authorId`, `version`, `decision ReviewDecision`, `comments?`, `createdAt`, `updatedAt`, `@@index([submissionId])`. **`authorId` has no FK.** Links to `Submission`, not `Thesis`. Append-only.
- `ReviewAnnotation`: `reviewId` (cascade), `chapter`, `page?`, `quote?`, `comment`, `createdAt`, `@@index([reviewId])`.
- `SimilarityReport`: `submissionId` **unique** (cascade), `provider`, `inputVersion`, `score=0`, `state SimilarityState=PENDING`, `metadata Json?`, `reportKey?`, `resolution SimilarityResolution?`, `resolutionNotes?`, `resolvedById?`, `resolvedAt?`, `createdAt`, `updatedAt`. **`resolvedById` has no FK.** Links to `Submission`.
- `SupervisorReport`: `thesisId` **unique** (cascade), `authorId`, `summary?`, `fileName`, `fileKey` **unique**, `fileSize`, `mimeType`, `checksum`, `submittedAt`. **`authorId` has no FK.**

## Defense

- `DefenseFile`: `thesisId` **unique** (cascade), `state DossierState=DRAFT`, `feedback?`, `verifiedAt?`, `createdAt`, `updatedAt`, items.
- `DefenseFileItem`: `defenseFileId` (cascade), `type DossierItemType`, `name`, `fileKey?`, `status ItemStatus=PENDING`, `createdAt`, `updatedAt`, `@@unique([defenseFileId, type])`, `@@index([defenseFileId])`.
- `Committee`: `name`, `createdAt`, `updatedAt`, members, defenseSlots.
- `CommitteeMember`: `committeeId` (cascade), `userId` (cascade), `role CommitteeMemberRole=MEMBER`, `createdAt`, `@@unique([committeeId, userId])`, `@@index([committeeId])`, `@@index([userId])`.
- `DefenseSlot`: `thesisId?` **unique** (`→Thesis`, **setNull**), `committeeId?` (`→Committee`, **setNull**), `date`, `startTime` (`HH:MM` string), `endTime`, `durationMinutes=20`, `room`, `status SlotStatus=DRAFT`, `order=0`, `createdAt`, `updatedAt`, `@@index([committeeId, date])`. Optional gradingSession. (No `slot` column, no "unique active" partial index.)
- `GradingSession`: `defenseSlotId` **unique** (cascade), `state GradingState=OPEN`, `finalAverage?`, `closedAt?`, `createdAt`, `updatedAt`, grades, minutes.
- `Grade`: `gradingSessionId` (cascade), `memberId`, `criterion="general"`, `value Float`, `weight=1.0`, `comments?`, `createdAt`, `updatedAt`, `@@unique([gradingSessionId, memberId, criterion])`, `@@index([gradingSessionId])`. **`memberId` has no FK.** Weighted mean uses `value × weight`.
- `DefenseMinutes`: `gradingSessionId` **unique** (cascade), `pdfKey`, `checksum`, `status MinutesStatus=FINALIZED`, `createdAt`, `updatedAt`.

## Messaging

- `Conversation`: `thesisId?` **unique** (`→Thesis`, **setNull**), `createdAt`, `updatedAt`, participants, messages. `@@unique` but nullable; app enforces one conversation per thesis via `ensureForThesis`.
- `ConversationParticipant`: `conversationId` (cascade), `userId` (cascade), `createdAt`, `@@unique([conversationId, userId])`, `@@index`, both.
- `Message`: `conversationId` (cascade), `senderId` (`→User`, **restrict**), `content`, `readAt?`, `emailAlertedAt?`, `createdAt`, `@@index([conversationId, createdAt])`, `@@index([senderId])`, attachments.
- `Attachment`: `messageId` (cascade), `fileKey` **unique**, `fileName`, `fileSize`, `mimeType`, `checksum`, `createdAt`, `@@index([messageId])`.

## Audit

- `AuditEvent`: `actorId` (`→User`, **restrict**), `action`, `targetType`, `targetId`, `metadata Json?`, `createdAt`, `@@index([targetId, createdAt])`, `@@index([actorId])`. (No `at`.)

## Capacity atomicity

Proposal approval runs inside `runInTransaction` and executes raw SQL `UPDATE "CoordinatorProfile" SET "acceptedCount" = "acceptedCount" + 1, "updatedAt" = NOW() WHERE "id" = $1 AND "acceptedCount" < "quota"`. Zero affected rows raises `DomainError("conflict", …)` (HTTP 409). Submission lock uses `UPDATE ... WHERE state = current` + conflict on zero rows. There are no partial unique indexes.
