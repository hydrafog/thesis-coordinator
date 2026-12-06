# Topic proposal

Students browse advisors by research area and open capacity on `/proposals` (`Find an Advisor`), submit a structured proposal, and track status on `/supervision` (`My Thesis`). Advisors review incoming proposals on `/students` (`My Students`) and click `Approve`, `Ask for edits`, or `Reject` inside the right contextual inspector. Capacity is enforced atomically in PostgreSQL, not display-only. Feature slice: `src/features/proposals`.

## Flow

```mermaid
flowchart TD
    S[Student] --> D[Browse advisors: /proposals CoordinatorDirectory]
    D --> P[ProposalForm create -> submitProposalAction]
    P --> C[Advisor: /students StudentTable -> StudentDetailInspector -> DecisionPanel]
    C -->|Approve| A{atomic acceptedCount < quota?}
    A -->|yes| OK[acceptedCount+1; thesis IN_PROGRESS; conversation; milestones; assignment PDF; events; email]
    A -->|no| ERR[conflict 409]
    C -->|Ask for edits| R[Student revises -> reviseProposalAction]
    C -->|Reject| RJ[Reason recorded; notify student]
```

## Proposal model

`Proposal`: `title`, `description`, `objectives`, `technologies`, `state`, `revision`, `@@unique([thesisId, revision])`. Validation (`submitProposalSchema`): title 5–180, description 20–2000, objectives 10–1500, technologies 2–500, `coordinatorId`. Decision (`decideProposalSchema`): `decision APPROVED|REJECTED|CHANGES_REQUESTED`, `reason` `<=1000` (minimum 3 characters for `REJECTED` and `CHANGES_REQUESTED`). Valid transitions: `DRAFT -> SUBMITTED`, `SUBMITTED -> APPROVED|REJECTED|CHANGES_REQUESTED`, `CHANGES_REQUESTED -> SUBMITTED|APPROVED|REJECTED`. (`submitProposalAction` creates directly in `SUBMITTED`.)

## Capacity

`CoordinatorProfile.quota` is constrained to 5–7 (DB default 6); `remainingCapacity = max(0, quota - acceptedCount)`. Approval executes an atomic guarded `UPDATE ... WHERE acceptedCount < quota`. `capacity.changed` emits `{coordinatorId, quota, acceptedCount, remainingCapacity}` to `CoordinatorDirectory` (`CapacityBar`). Advisors manage quota in `/onboarding` (`assertQuotaCoversAccepted`) and view capacity in `/overview` and `/students` (`PlacesMeter`).

## Decision record and approval side effects

Every decision records an `AuditEvent` `proposal.decided` (`{actorId, decidedAt, reason, revision, result}`), emits realtime `proposal.decided`, and sends plain-text Thesara email (`proposalSubmittedAlert`, `proposalDecisionNotice`, linking approved students to `/supervision` and others to `/proposals`).

On approval: thesis moves to `IN_PROGRESS`, a private `Conversation` opens between student and advisor, 3 default milestones are seeded if none exist, the signed assignment PDF is stored under `APPROVAL_RECORD`, and `proposal.decided` + `capacity.changed` events publish after commit. See [Approval & deadlines](approval-deadlines.md) and [PDF generation](../architecture/pdf-generation.md).

## Components

`CoordinatorDirectory`, `ProposalForm`, `ProposalList`, `DecisionPanel`, `StudentTable`, `StudentDetailInspector`, `StudentThesisView`.
