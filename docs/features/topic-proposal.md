# Topic proposal

Students browse coordinators by research area + remaining capacity, submit a structured proposal; coordinator approves / rejects / requests changes. Capacity is a concurrency boundary, not display-only. Events published after commit. Real page: `/proposals`, `/students`. Feature `src/features/proposals`.

## Flow

```mermaid
flowchart TD
    S[Student] --> D[Browse coordinators: /proposals CoordinatorDirectory]
    D --> P[ProposalForm create -> submitProposalAction]
    P --> C[Coordinator: /students StudentTable -> DecisionPanel -> decideProposalAction]
    C -->|approve| A{atomic acceptedCount < quota?}
    A -->|yes| OK[acceptedCount+1; thesis IN_PROGRESS; conversation; milestones; assignment PDF; events; email]
    A -->|no| ERR[conflict 409]
    C -->|request changes| R[Student revise -> reviseProposalAction]
    C -->|reject| RJ[reason; notify]
```

## Proposal model

`Proposal`: `title`, `description`, `objectives`, `technologies`, `state`, `revision`, `@@unique([thesisId, revision])`. Submit schema: title 5–180, description 20–2000, objectives 10–1500, technologies 2–500, `coordinatorId`. Decision `decideProposalSchema`: `decision APPROVED|REJECTED|CHANGES_REQUESTED`, `reason` ≤1000; **reason ≥3 for reject/changes**. No `DRAFT`→approved; `DRAFT→SUBMITTED`, `CHANGES_REQUESTED→SUBMITTED/APPROVED/REJECTED`. (`DRAFT` proposals aren't created by `submitProposalAction`, which submits directly.)

## Capacity

`quota` 5–7 (DB default 6); `acceptedCount`; `remainingCapacity=max(0,quota-acceptedCount)`; `hasOpenCapacity`; `assertHasOpenCapacity`. Approval atomic raw `UPDATE ... WHERE acceptedCount < quota`. `capacity.changed` `{coordinatorId,quota,acceptedCount,remainingCapacity}`. `CoordinatorDirectory` filters/opens; `CapacityBar`. `/onboarding` quota edit. `StudentTable` quota display. `CoordinatorProfile` can't set quota < acceptedCount.

## Decision record

`AuditEvent` `proposal.decided` `{actorId,decidedAt,reason,revision,result}` `result∈approved|rejected|revision_requested`; also `proposal.submitted`,`proposal.revised`. `ProposalView.lastDecision`. Realtime `proposal.decided`. Email `proposalSubmittedAlert`, `proposalDecisionNotice`. Approval `link=/supervision`, else `/proposals`.

## Side effects on approval

thesis `IN_PROGRESS`; `Conversation` (student+coordinator); 3 milestones if none; assignment PDF `APPROVAL_RECORD`; `proposal.decided`; `capacity.changed`. See [Approval & deadlines](approval-deadlines.md), [PDF generation](../architecture/pdf-generation.md).

## Components

`CoordinatorDirectory`, `ProposalForm`, `ProposalList`, `DecisionPanel`, `StudentTable`. `proposalStateToBadge`. `formatDateTime`.
