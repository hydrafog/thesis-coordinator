# Thesis workflow

The lifecycle has three stages. Thesis status (`ThesisStatus`) starts `PROPOSED` and becomes `IN_PROGRESS` on approval; `SUBMITTED`/`DEFENDED`/`ARCHIVED` exist but are not automatically set by the current actions.

## Stage diagram

```mermaid
flowchart LR
    subgraph Approval
        A1[Coordinator discovery] --> A2[Proposal submission]
        A2 --> A3[Decision]
        A3 --> A4[Assignment PDF]
    end
    subgraph Supervision
        B1[Milestones] --> B2[Drafts and reviews]
        B2 --> B3[Similarity check]
        B3 --> B4[Coordinator report]
    end
    subgraph Defense
        C1[Dossier verification] --> C2[20-minute slot]
        C2 --> C3[Committee grading]
        C3 --> C4[Minutes recorded]
    end
    A4 --> B1
    B4 --> C1
```

## Proposal state machine

`ProposalState`: `DRAFT`, `SUBMITTED`, `CHANGES_REQUESTED`, `APPROVED`, `REJECTED`. `revision` starts at 1. Transitions (`canTransitionProposal`):

- `DRAFT → SUBMITTED`
- `SUBMITTED → APPROVED | REJECTED | CHANGES_REQUESTED`
- `CHANGES_REQUESTED → SUBMITTED | APPROVED | REJECTED`
- `APPROVED → (terminal)`, `REJECTED → (terminal)`

A decision `reason` of at least 3 characters is required for `REJECTED` and `CHANGES_REQUESTED` (max 1000). Invalid transitions throw `DomainError("invalid_transition")`. Every decision writes an `AuditEvent` `proposal.decided` with `{actorId, decidedAt, reason, revision, result}` where `result ∈ approved | rejected | revision_requested`.

On **approval**, inside one transaction: atomic capacity check + `acceptedCount + 1`, `Thesis.status → IN_PROGRESS`, private conversation created (student + coordinator), three milestones seeded if none exist (Chapter 1 & Literature Review Draft +21d, Implementation & Evaluation Draft +45d, Final Thesis Submission +65d). After commit: `proposal.decided` + `capacity.changed` events, `proposalDecisionNotice` email to student, signed assignment PDF generated and stored (`APPROVAL_RECORD`); upload failure is logged and swallowed. On submission/revision, `proposal.decided` + `proposalSubmittedAlert` email to coordinator. A coordinator cannot approve past `quota` (`conflict`).

## Submission state machine

`SubmissionState`: `OPEN`, `LOCKED`, `SUPERSEDED`. `SubmissionAction` transitions (`transitionSubmission`):

- `LOCK`: `OPEN | SUPERSEDED → LOCKED`, sets `lockedAt`
- `SUPERSEDE`: `LOCKED → SUPERSEDED`, clears `lockedAt`, requires staff + reason ≥10 chars (max 500)

A locked submission cannot receive new versions (`submission_locked`) and cannot be reviewed. Locking requires the latest version to have an approving review (`deriveReviewState === "approved"`). Uploads on `OPEN`/`SUPERSEDED` create the next `FileVersion`. Review state per submission: `pending | approved | changes-requested | rejected` from the latest review on the latest version. Lock/supersede run in transactions with `UPDATE ... WHERE state` + conflict, and write `submission.lock` / `submission.supersede` audit events. See [Files & submissions](../features/files-submissions.md).

## Supervisor report readiness

A supervisor report can be submitted only when the thesis has a **locked final submission** whose latest version has an **approving review** and a **completed similarity check on that same version** with resolution `ACCEPTED`. Blockers (`supervisorReportBlockers`): not locked; review not approved; similarity not run / not on latest version / not `COMPLETED` / not `ACCEPTED`. PDF only; summary ≤1000. Re-submission replaces the file (old object removed).

## Dossier state machine

`DossierState`: `DRAFT`, `SUBMITTED`, `VERIFIED`, `RETURNED`. (`transitionDossierState`.)

- `SUBMIT`: `DRAFT | RETURNED → SUBMITTED`
- `VERIFY`: `SUBMITTED → VERIFIED`, only if all four mandatory items `COMPLETE`
- `RETURN`: `SUBMITTED → RETURNED`, non-empty `feedback`

Mandatory items (`MANDATORY_DOSSIER_TYPES`): `FINAL_THESIS`, `COORDINATOR_REPORT`, `SIMILARITY_REPORT`, `APPROVAL_RECORD`. `INSTITUTIONAL_DOC` is optional. A slot can be scheduled only for a `VERIFIED` dossier. On `VERIFIED`, `verifiedAt` is set. See [Defense file](../features/defense-file.md).

## Defense scheduling

`SlotStatus`: `DRAFT`, `SCHEDULED`, `COMPLETED`, `CANCELLED`. Every slot is exactly **20 minutes** (`DEFENSE_SLOT_DURATION_MINUTES`); `endTime = startTime + 20`. Conflict checks (`checkDefenseSlotConflicts`): same-day half-open overlap; room match (case-insensitive); shared committee member; supervisor cannot sit on own committee. A committee has ≥1 member and exactly one `PRESIDENT`. Created slots are `SCHEDULED`. Reordering rewrites `order`. See [Defense scheduling](../features/defense-scheduling.md).

## Grading state machine

`GradingState`: `OPEN`, `CLOSED`, `ARCHIVED`. A `GradingSession` is created per slot on first gradebook load. `Grade` values are 1.00–10.00; `criterion` default `"general"`; `weight` default 1.0; upsert per `(gradingSessionId, memberId, criterion)`. Live mean = `Σ value×weight / Σ weight` over valid grades, rounded 2dp. Edits blocked when `CLOSED`. Closing (`closeGradingSessionAction`) requires every committee member to have ≥1 valid grade and session not closed; it computes `finalAverage`, sets `CLOSED` + `closedAt`, then writes a `DefenseMinutes(FINALIZED)` with `pdfKey` + `checksum`. **No PDF bytes are produced or stored, no email is sent, no realtime event is emitted.** See [Live gradebook](../features/live-gradebook.md) and [PDF generation](pdf-generation.md).

## Transition matrix

| From | To | Actor | Precondition | Side effect |
|---|---|---|---|---|
| proposal `DRAFT` | `SUBMITTED` | Student | Proposal complete | Notify coordinator; `proposal.decided` |
| proposal `SUBMITTED` | `CHANGES_REQUESTED` | Coordinator | Reason ≥3 | Notify student; `proposal.decided` |
| proposal `SUBMITTED`/`CHANGES_REQUESTED` | `APPROVED` | Coordinator | `acceptedCount < quota` (atomic) | `acceptedCount+1`; thesis `IN_PROGRESS`; conversation; milestones; assignment PDF; `proposal.decided`; `capacity.changed`; email |
| proposal `SUBMITTED`/`CHANGES_REQUESTED` | `REJECTED` | Coordinator | Reason ≥3 | Notify student; `proposal.decided` |
| proposal `CHANGES_REQUESTED` | `SUBMITTED` | Student | Revise + resubmit | Notify coordinator; `proposal.decided` |
| submission `OPEN`/`SUPERSEDED` | `LOCKED` | Supervising coordinator | Latest version approved | `lockedAt`; `submission.lock` audit |
| submission `LOCKED` | `SUPERSEDED` | Administrator/secretary | Reason ≥10 | `submission.supersede` audit |
| dossier `DRAFT`/`RETURNED` | `SUBMITTED` | Student/admin | — | — |
| dossier `SUBMITTED` | `VERIFIED` | Staff | 4 mandatory items complete | `verifiedAt` |
| dossier `SUBMITTED` | `RETURNED` | Staff | Feedback | — |
| grading `OPEN` | `CLOSED` | (no in-action role check) | All members graded | `finalAverage`; `closedAt`; `DefenseMinutes FINALIZED` |

Every transition is validated; invalid transitions return a typed `DomainError`, not a silent change.
