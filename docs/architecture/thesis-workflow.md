# Thesis workflow

The Thesara lifecycle has three stages. `ThesisStatus` starts at `PROPOSED` and transitions to `IN_PROGRESS` on proposal approval (`SUBMITTED`, `DEFENDED`, and `ARCHIVED` exist in the enum and are not automatically set by current actions).

## Stage diagram

```mermaid
flowchart LR
    subgraph Approval
        A1[Advisor discovery /proposals] --> A2[Proposal submission]
        A2 --> A3[Decision /students]
        A3 --> A4[Assignment PDF]
    end
    subgraph Supervision
        B1[Milestones /supervision] --> B2[Drafts & feedback /students?tab=feedback]
        B2 --> B3[Similarity check]
        B3 --> B4[Advisor report]
    end
    subgraph Defense
        C1[Dossier verification /dossiers] --> C2[20-minute slot /admin/schedule]
        C2 --> C3[Committee grading /coordinator/schedule?tab=grading]
        C3 --> C4[Final grade /defense]
    end
    A4 --> B1
    B4 --> C1
```

## Proposal state machine

`ProposalState`: `DRAFT`, `SUBMITTED`, `CHANGES_REQUESTED`, `APPROVED`, `REJECTED`. `revision` starts at 1. Allowed transitions (`canTransitionProposal`):

- `DRAFT -> SUBMITTED`
- `SUBMITTED -> APPROVED | REJECTED | CHANGES_REQUESTED`
- `CHANGES_REQUESTED -> SUBMITTED | APPROVED | REJECTED`
- `APPROVED` and `REJECTED` are terminal.

Decisions `REJECTED` and `CHANGES_REQUESTED` (`Ask for edits` in UI) require a reason of 3–1000 characters. Every decision logs `AuditEvent` `proposal.decided` (`{actorId, decidedAt, reason, revision, result}`).

On **approval**, one transaction performs the atomic capacity increment (`acceptedCount < quota`), sets `Thesis.status = IN_PROGRESS`, opens the student–advisor private `Conversation`, and seeds three starter milestones (`+21d`, `+45d`, `+65d`) if none exist. After commit, Thesara emits `proposal.decided` and `capacity.changed`, emails `proposalDecisionNotice` (linking to `/supervision`), and stores the signed assignment PDF (`APPROVAL_RECORD`).

## Submission state machine

`SubmissionState`: `OPEN`, `LOCKED`, `SUPERSEDED` (`transitionSubmission`):

- `LOCK`: `OPEN | SUPERSEDED -> LOCKED` (sets `lockedAt`; requires an approving review on the latest version).
- `SUPERSEDE`: `LOCKED -> SUPERSEDED` (clears `lockedAt`; requires staff and reason of 10–500 characters; exported in `actions.ts`, not surfaced in UI).

Locked submissions block uploads (`submission_locked`) and further reviews. Locking writes `submission.lock`; superseding writes `submission.supersede`. See [Files & submissions](../features/files-submissions.md).

## Advisor report readiness

An advisor submits the final PDF report in `/students?tab=feedback` only when the thesis has a **locked final submission** whose latest version has an **approving review** and a **completed similarity check on that same version** resolved as `ACCEPTED`. `supervisorReportBlockers` lists any unmet prerequisite. Re-submission replaces the PDF and deletes the old object.

## Dossier state machine

`DossierState`: `DRAFT`, `SUBMITTED`, `VERIFIED`, `RETURNED` (`transitionDossierState`):

- `SUBMIT`: `DRAFT | RETURNED -> SUBMITTED`
- `VERIFY`: `SUBMITTED -> VERIFIED` (all 4 mandatory items `COMPLETE`; sets `verifiedAt`)
- `RETURN`: `SUBMITTED -> RETURNED` (non-empty `feedback`)

Mandatory items (`MANDATORY_DOSSIER_TYPES`): `FINAL_THESIS`, `COORDINATOR_REPORT`, `SIMILARITY_REPORT`, `APPROVAL_RECORD`. `INSTITUTIONAL_DOC` is optional. Scheduling a thesis requires `VERIFIED`. See [Defense file](../features/defense-file.md).

## Defense scheduling

`SlotStatus`: `DRAFT`, `SCHEDULED`, `COMPLETED`, `CANCELLED`. Every slot is **20 minutes** (`DEFENSE_SLOT_DURATION_MINUTES`). `checkDefenseSlotConflicts` blocks same-day half-open overlap, room clashes (case-insensitive), committee member double-booking, and placing a student's advisor on their committee. See [Defense scheduling](../features/defense-scheduling.md).

## Grading state machine

`GradingState`: `OPEN`, `CLOSED`, `ARCHIVED`. Opening `/coordinator/schedule?tab=grading` for a scheduled slot calls `createOrGetSession`. `Grade` rows store 1.00–10.00 scores (`weight=1.0` default); live mean is `sum(value * weight) / sum(weight)` rounded to 2 decimal places. Closing (`closeGradingSessionAction`) requires every committee member to hold at least one valid grade, sets `CLOSED`, `finalAverage`, and `closedAt`, and writes `DefenseMinutes(FINALIZED)` (`pdfKey`, `checksum`). The student views the finalized grade on `/defense`. See [Live gradebook](../features/live-gradebook.md) and [PDF generation](pdf-generation.md).

## Transition matrix

| From | To | Actor | Precondition | Side effect |
|---|---|---|---|---|
| proposal `DRAFT` | `SUBMITTED` | Student | Proposal complete | Notify advisor; `proposal.decided` |
| proposal `SUBMITTED` | `CHANGES_REQUESTED` | Advisor | Reason >= 3 chars | Notify student; `proposal.decided` |
| proposal `SUBMITTED`/`CHANGES_REQUESTED` | `APPROVED` | Advisor | `acceptedCount < quota` (atomic) | `acceptedCount+1`; `IN_PROGRESS`; conversation; milestones; assignment PDF; events; email |
| proposal `SUBMITTED`/`CHANGES_REQUESTED` | `REJECTED` | Advisor | Reason >= 3 chars | Notify student; `proposal.decided` |
| proposal `CHANGES_REQUESTED` | `SUBMITTED` | Student | Revise and resubmit | Notify advisor; `proposal.decided` |
| submission `OPEN`/`SUPERSEDED` | `LOCKED` | Supervising advisor | Latest version approved | `lockedAt`; `submission.lock` audit |
| submission `LOCKED` | `SUPERSEDED` | Administrator/secretary | Reason >= 10 chars | `submission.supersede` audit |
| dossier `DRAFT`/`RETURNED` | `SUBMITTED` | Student/admin | — | — |
| dossier `SUBMITTED` | `VERIFIED` | Staff | 4 mandatory items complete | `verifiedAt` |
| dossier `SUBMITTED` | `RETURNED` | Staff | Feedback | — |
| grading `OPEN` | `CLOSED` | Committee/staff (middleware-gated) | All members graded | `finalAverage`; `closedAt`; `DefenseMinutes FINALIZED` |
