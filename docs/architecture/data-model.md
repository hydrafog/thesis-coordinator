# Data model

The data model uses stable `cuid()` identifiers, timestamps, explicit ownership, and foreign keys. Enumerated workflow values are validated at the application boundary and stored as PostgreSQL enums. [`prisma/schema.prisma`](../../prisma/schema.prisma) is the source of truth; full column-level detail is in [Database schema](database-schema.md).

In the UI and plain-school documentation, the supervising faculty role is labeled **Advisor**; in PostgreSQL and Prisma, that role and profile model remain `UserRole.COORDINATOR` and `CoordinatorProfile`.

## Core entities

| Entity | Purpose |
|---|---|
| `User` | Identity, institutional email, account status, optional profiles |
| `RoleAssignment` | Role grant; a user may hold many roles (`STUDENT`, `COORDINATOR` [Advisor in UI], `COMMITTEE_MEMBER`, `COMMITTEE_PRESIDENT`, `ADMINISTRATOR`, `SECRETARY`) |
| `StudentProfile` | Study group for a student |
| `CoordinatorProfile` | Advisor research areas, supervision `quota`, and `acceptedCount` |
| `Thesis` | Canonical record for a student's thesis lifecycle; at most one advisor (`coordinatorId`) |
| `Proposal` | Revisioned topic proposal with state (`title`, `description`, `objectives`, `technologies`) |
| `Milestone` | Deadline and completion for a thesis; optional link to proposal |
| `Submission` | Versioned draft or final submission (`OPEN`/`LOCKED`/`SUPERSEDED`); optional milestone |
| `FileVersion` | Uploaded PDF/ZIP file metadata, object key, SHA-256 checksum, and cached extracted text |
| `Review` | Advisor feedback on a submission version; decision; append-only |
| `ReviewAnnotation` | Chapter-level annotation (`chapter`, optional `page`, optional `quote`, `comment`) |
| `SimilarityReport` | Local similarity result, provider, score, state, metadata, advisor resolution |
| `SupervisorReport` | Advisor's final PDF report for a thesis |
| `DefenseFile` | Defense dossier (`DRAFT`/`SUBMITTED`/`VERIFIED`/`RETURNED`) and return feedback |
| `DefenseFileItem` | Checklist item (`FINAL_THESIS`, `COORDINATOR_REPORT`, `SIMILARITY_REPORT`, `APPROVAL_RECORD`, `INSTITUTIONAL_DOC`) |
| `Committee` | Named examination committee |
| `CommitteeMember` | Committee membership (`PRESIDENT`/`MEMBER`) |
| `DefenseSlot` | 20-minute defense session (date, `HH:MM` start/end, room, status, order, optional thesis and committee) |
| `GradingSession` | Per-slot grading (`OPEN`/`CLOSED`/`ARCHIVED`, `finalAverage`, `closedAt`) |
| `Grade` | Per-member per-criterion 1–10 score with weight and optional comments |
| `DefenseMinutes` | Recorded minutes key, checksum, and `FINALIZED` status |
| `Conversation` | One private conversation per thesis |
| `ConversationParticipant` | Membership in a conversation |
| `Message` | Private message with `readAt`, `emailAlertedAt`, and attachments |
| `Attachment` | Message attachment metadata, object key, and checksum |
| `AuditEvent` | `actorId`, `action`, `targetType`, `targetId`, `metadata`, `createdAt` |
| `Account`, `Session`, `VerificationToken` | Auth.js support tables (`Account`/`Session` unused under JWT sessions; `VerificationToken` backs email confirmation) |

## Relationships

```mermaid
erDiagram
    User ||--o{ RoleAssignment : holds
    User ||--o| StudentProfile : has
    User ||--o| CoordinatorProfile : has
    StudentProfile ||--o{ Thesis : owns
    CoordinatorProfile ||--o{ Thesis : supervises
    Thesis ||--o{ Proposal : has
    Thesis ||--o{ Milestone : has
    Milestone }o--|| Proposal : optional
    Thesis ||--o{ Submission : has
    Submission ||--o{ FileVersion : has
    Submission ||--o{ Review : receives
    Review ||--o{ ReviewAnnotation : has
    Submission ||--o| SimilarityReport : has
    Thesis ||--o| SupervisorReport : has
    Thesis ||--o| DefenseFile : has
    DefenseFile ||--o{ DefenseFileItem : has
    Thesis ||--o| DefenseSlot : schedules
    DefenseSlot }o--|| Committee : assigned
    Committee ||--o{ CommitteeMember : includes
    DefenseSlot ||--o| GradingSession : opens
    GradingSession ||--o{ Grade : contains
    GradingSession ||--o| DefenseMinutes : produces
    Thesis ||--o| Conversation : has
    Conversation ||--o{ ConversationParticipant : has
    Conversation ||--o{ Message : contains
    Message ||--o{ Attachment : has
    User ||--o{ AuditEvent : triggers
```

- A user may hold multiple roles.
- A thesis belongs to one student and has at most one advisor (`coordinatorId`).
- A private conversation has exactly the student and advisor as participants.
- A committee is shared across many defense slots; each `DefenseSlot` has a unique optional `thesisId` and at most one `GradingSession`.

## Advisor capacity (`CoordinatorProfile`)

`CoordinatorProfile.quota` defaults to 6 in PostgreSQL and is validated to 5–7 in application logic. Proposal approval increments `acceptedCount` atomically with `UPDATE "CoordinatorProfile" SET "acceptedCount" = "acceptedCount" + 1 WHERE "id" = $1 AND "acceptedCount" < "quota"`. `remainingCapacity = max(0, quota - acceptedCount)`.

See [Database schema](database-schema.md) for every column, enum value, unique constraint, index, and cascade rule.
