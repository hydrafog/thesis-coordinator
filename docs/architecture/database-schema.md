# Database schema

The complete schema lives in [`prisma/schema.prisma`](../../prisma/schema.prisma) (PostgreSQL, Prisma 6, `prisma-client-js`). There is **no committed `prisma/migrations/` directory**; `prisma/` contains `schema.prisma` and `seed.mjs`. Schema is applied with `prisma db push` (`pnpm db:push`, and Compose `db-init`); Prisma Client is generated with `pnpm db:generate`; synthetic demo accounts and a sample thesis seed via `pnpm db:seed` (password `demo123`).

Schema names retain `COORDINATOR` / `CoordinatorProfile` for relational and API stability while the UI labels that role **Advisor**. Every model uses `id String @id @default(cuid())`.

## Enums

- `UserRole`: `STUDENT`, `COORDINATOR` (Advisor in UI), `COMMITTEE_MEMBER`, `COMMITTEE_PRESIDENT`, `ADMINISTRATOR`, `SECRETARY`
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
- `GradingState`: `OPEN`, `CLOSED`, `ARCHIVED` (application writes `OPEN`/`CLOSED`)
- `MinutesStatus`: `DRAFT`, `FINALIZED` (application writes `FINALIZED`)

## Identity

- `Account` (`userId`, `type`, `provider`, `providerAccountId`, tokens, `@@unique([provider, providerAccountId])`, `@@index([userId])`, `userId -> User` cascade). Unused under JWT sessions.
- `Session` (`sessionToken` unique, `userId`, `expires`, `@@index([userId])`, cascade). Unused under JWT sessions.
- `VerificationToken` (`identifier`, `token` unique, `expires`, `@@unique([identifier, token])`). Email confirmation; 24h TTL.
- `User`: `name?`, `email` **unique**, `emailVerified?`, `image?`, `hashedPassword?`, `status AccountStatus=ACTIVE`, `createdAt`, `updatedAt`.
- `RoleAssignment`: `userId`, `role`, `createdAt`, `@@unique([userId, role])`, `@@index([userId])`, `userId -> User` cascade.
- `StudentProfile`: `userId` unique, `studyGroup`, `createdAt`, `updatedAt`, `userId -> User` cascade, `theses`.
- `CoordinatorProfile`: `userId` unique, `researchAreas`, `quota=6`, `acceptedCount=0`, `createdAt`, `updatedAt`, `userId -> User` cascade, `theses`. (Application constrains `quota` to 5–7.)

## Thesis and proposals

- `Thesis`: `studentId` (`-> StudentProfile`, **restrict**), `coordinatorId?` (`-> CoordinatorProfile`, **setNull**), `title`, `description?`, `status ThesisStatus=PROPOSED`, `createdAt`, `updatedAt`, `@@index([studentId])`, `@@index([coordinatorId])`.
- `Proposal`: `thesisId` (cascade), `title`, `description?`, `objectives?`, `technologies?`, `state ProposalState=DRAFT`, `revision=1`, `createdAt`, `updatedAt`, `@@unique([thesisId, revision])`, `@@index([thesisId])`.
- `Milestone`: `thesisId` (cascade), `proposalId?` (`-> Proposal`, **setNull**), `title`, `description?`, `dueAt`, `completedAt?`, `state MilestoneState=PENDING`, `createdAt`, `updatedAt`, `@@index([thesisId])`.

## Submissions, review, similarity

- `Submission`: `thesisId` (cascade), `milestoneId?` (`-> Milestone`, **setNull**), `title`, `notes?`, `state SubmissionState=OPEN`, `lockedAt?`, `createdAt`, `updatedAt`, `@@index([thesisId])`, `@@index([milestoneId])`.
- `FileVersion`: `submissionId` (cascade), `version`, `uploadedById` (no FK), `fileName`, `fileKey` **unique**, `fileSize`, `mimeType`, `checksum`, `extractedText?`, `createdAt`, `@@unique([submissionId, version])`, `@@index([submissionId])`.
- `Review`: `submissionId` (cascade), `authorId` (no FK), `version`, `decision ReviewDecision`, `comments?`, `createdAt`, `updatedAt`, `@@index([submissionId])`. Append-only.
- `ReviewAnnotation`: `reviewId` (cascade), `chapter`, `page?`, `quote?`, `comment`, `createdAt`, `@@index([reviewId])`.
- `SimilarityReport`: `submissionId` **unique** (cascade), `provider`, `inputVersion`, `score=0`, `state SimilarityState=PENDING`, `metadata Json?`, `reportKey?`, `resolution SimilarityResolution?`, `resolutionNotes?`, `resolvedById?` (no FK), `resolvedAt?`, `createdAt`, `updatedAt`.
- `SupervisorReport`: `thesisId` **unique** (cascade), `authorId` (no FK), `summary?`, `fileName`, `fileKey` **unique**, `fileSize`, `mimeType`, `checksum`, `submittedAt`.

## Defense

- `DefenseFile`: `thesisId` **unique** (cascade), `state DossierState=DRAFT`, `feedback?`, `verifiedAt?`, `createdAt`, `updatedAt`.
- `DefenseFileItem`: `defenseFileId` (cascade), `type DossierItemType`, `name`, `fileKey?`, `status ItemStatus=PENDING`, `createdAt`, `updatedAt`, `@@unique([defenseFileId, type])`, `@@index([defenseFileId])`.
- `Committee`: `name`, `createdAt`, `updatedAt`.
- `CommitteeMember`: `committeeId` (cascade), `userId` (cascade), `role CommitteeMemberRole=MEMBER`, `createdAt`, `@@unique([committeeId, userId])`, `@@index([committeeId])`, `@@index([userId])`.
- `DefenseSlot`: `thesisId?` **unique** (`-> Thesis`, **setNull**), `committeeId?` (`-> Committee`, **setNull**), `date`, `startTime` (`HH:MM`), `endTime`, `durationMinutes=20`, `room`, `status SlotStatus=DRAFT`, `order=0`, `createdAt`, `updatedAt`, `@@index([committeeId, date])`.
- `GradingSession`: `defenseSlotId` **unique** (cascade), `state GradingState=OPEN`, `finalAverage?`, `closedAt?`, `createdAt`, `updatedAt`.
- `Grade`: `gradingSessionId` (cascade), `memberId` (no FK), `criterion="general"`, `value Float`, `weight=1.0`, `comments?`, `createdAt`, `updatedAt`, `@@unique([gradingSessionId, memberId, criterion])`, `@@index([gradingSessionId])`.
- `DefenseMinutes`: `gradingSessionId` **unique** (cascade), `pdfKey`, `checksum`, `status MinutesStatus=FINALIZED`, `createdAt`, `updatedAt`.

## Messaging and audit

- `Conversation`: `thesisId?` **unique** (`-> Thesis`, **setNull**), `createdAt`, `updatedAt`.
- `ConversationParticipant`: `conversationId` (cascade), `userId` (cascade), `createdAt`, `@@unique([conversationId, userId])`.
- `Message`: `conversationId` (cascade), `senderId` (`-> User`, **restrict**), `content`, `readAt?`, `emailAlertedAt?`, `createdAt`, `@@index([conversationId, createdAt])`, `@@index([senderId])`.
- `Attachment`: `messageId` (cascade), `fileKey` **unique**, `fileName`, `fileSize`, `mimeType`, `checksum`, `createdAt`, `@@index([messageId])`.
- `AuditEvent`: `actorId` (`-> User`, **restrict**), `action`, `targetType`, `targetId`, `metadata Json?`, `createdAt`, `@@index([targetId, createdAt])`, `@@index([actorId])`.

## Capacity atomicity

Proposal approval runs inside `runInTransaction` and executes raw SQL `UPDATE "CoordinatorProfile" SET "acceptedCount" = "acceptedCount" + 1, "updatedAt" = NOW() WHERE "id" = $1 AND "acceptedCount" < "quota"`. Zero affected rows raises `DomainError("conflict", ...)` (HTTP 409). Submission lock uses `UPDATE ... WHERE state = current` with conflict on zero rows.
