# Data model

The data model uses stable `cuid()` identifiers, timestamps, explicit ownership, and foreign keys. Enumerated workflow values are validated at the application boundary and stored as PostgreSQL enums. The schema in [`prisma/schema.prisma`](../../prisma/schema.prisma) is the source of truth; this page summarizes it. Full column-level detail is in [Database schema](database-schema.md).

## Core entities

| Entity | Purpose |
|--------|---------|
| `User` | Identity, institutional email, account status, optional profiles |
| `RoleAssignment` | Role grant; a user may hold many roles (`STUDENT`, `COORDINATOR`, `COMMITTEE_MEMBER`, `COMMITTEE_PRESIDENT`, `ADMINISTRATOR`, `SECRETARY`) |
| `StudentProfile` | Study group for a student |
| `CoordinatorProfile` | Research areas, supervision `quota`, `acceptedCount` |
| `Thesis` | Canonical record for a student's thesis lifecycle; one optional coordinator |
| `Proposal` | Revisioned topic proposal with state; `title`, `description`, `objectives`, `technologies` |
| `Milestone` | Deadline + completion for a thesis; optional link to proposal |
| `Submission` | Versioned draft/final submission; `OPEN`/`LOCKED`/`SUPERSEDED`; optional milestone |
| `FileVersion` | Uploaded PDF/ZIP file metadata + object key + SHA-256 + extracted text |
| `Review` | Supervisor feedback on a submission version; decision; append-only |
| `ReviewAnnotation` | Chapter-level annotation (chapter, optional page, optional quote, comment) |
| `SimilarityReport` | Similarity-check result, provider, score, state, metadata, coordinator resolution |
| `SupervisorReport` | Coordinator's final PDF report for a thesis |
| `DefenseFile` | Defense dossier; `DRAFT`/`SUBMITTED`/`VERIFIED`/`RETURNED`; feedback |
| `DefenseFileItem` | Checklist item; type; `PENDING`/`COMPLETE`; optional object key |
| `Committee` | Named examination committee |
| `CommitteeMember` | Membership; `PRESIDENT`/`MEMBER` |
| `DefenseSlot` | 20-minute defense session; date, `HH:MM` start/end, room, status, order; optional thesis + committee |
| `GradingSession` | Per-slot grading; `OPEN`/`CLOSED`/`ARCHIVED`; `finalAverage`; `closedAt` |
| `Grade` | Per-member per-criterion score 1–10 with weight + comments |
| `DefenseMinutes` | Recorded minutes key + checksum + `FINALIZED` status |
| `Conversation` | One conversation per thesis; optional thesis link |
| `ConversationParticipant` | Membership in a conversation |
| `Message` | Private message; `readAt`, `emailAlertedAt`, attachments |
| `Attachment` | Message attachment metadata + object key + checksum |
| `AuditEvent` | `actorId`, `action`, `targetType`, `targetId`, `metadata`, `createdAt` |
| `Account`, `Session`, `VerificationToken` | Auth.js support tables; `Account`/`Session` present but unused (JWT sessions); `VerificationToken` for email confirmation |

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

- A user may hold more than one role.
- A thesis belongs to one student and has **at most one** coordinator.
- A thesis has many proposal revisions, milestones, submissions, reviews, and messages.
- A conversation has exactly the student and coordinator as participants and is created when a coordinator is assigned.
- A committee is shared across many defense slots; it is not 1:1 with a slot.
- A defense slot has at most one grading session; `thesisId` on a slot is unique.

## Coordinator capacity

`CoordinatorProfile.quota` defaults to 6 in the database and is constrained to 5–7 by application validation. `acceptedCount` counts supervised theses. Proposal approval increments `acceptedCount` atomically with a guarded `UPDATE ... WHERE acceptedCount < quota`; `remainingCapacity = max(0, quota - acceptedCount)`.

## Full schema

See [Database schema](database-schema.md) for every model, column, enum value, unique constraint, index, and cascade behavior.
