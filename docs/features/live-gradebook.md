# Live gradebook

Controlled grading session per defense slot. Committee members enter 1–10 scores independently; weighted live mean; close locks scores; minutes recorded. **No result email, no real PDF stored, no realtime emitted.** Pages `/gradebook`, `/results`. Feature `src/features/grading`.

## Grading flow

```mermaid
sequenceDiagram
    participant M as Committee member
    participant G as GradingSession
    participant S as Student

    M->>G: submitGradeAction (OPEN)
    G-->>M: live weighted mean (revalidate)
    M->>G: closeGradingSessionAction (all members graded)
    G->>G: CLOSED + finalAverage + closedAt
    G->>G: DefenseMinutes FINALIZED (key + checksum only)
    Note over S: /results shows finalAverage once CLOSED
```

## Model

`GradingSession` per `defenseSlotId`; `GradingState OPEN|CLOSED|ARCHIVED` (app uses OPEN/CLOSED); `finalAverage`,`closedAt`. `Grade` `memberId`,`criterion="general"`,`value`,`weight=1.0`,`comments?`,`@@unique([gradingSessionId,memberId,criterion])`. `DefenseMinutes` `pdfKey`,`checksum`,`FINALIZED`. `CommitteeMemberGradeRow`.

- Grade **1.00–10.00** (`GRADE_MIN/MAX`, `validateGradeValue`); invalid dropped from mean; `NaN` rejected. `weight≤0→1`.
- `createOrGetSession` **write-on-read** on `/gradebook`. `gradingRepository`.
- `submitGradeAction`: validate; not closed; upsert; recompute; `revalidatePath`. **No committee-membership check.**
- `canCloseGradingSession`: not closed; **every committee member has ≥1 valid grade**. `closeGradingSessionAction`: re-check; compute `finalAverage`; `closeSession`; `generateDefenseMinutesDocument`; `saveMinutes`. **No role/president check; no `requireUser`.** No `gradebook.closed`. Session closed before minutes; PDF/minutes failure leaves `CLOSED`. `studyGroup="Faculty of Computer Science"`; room `"B204"`.
- No `ARCHIVED` transition. No admin correction. No realtime. See [PDF generation](../architecture/pdf-generation.md) + [Security gaps](../security-compliance/security.md).

## Mean

Weighted `computeLiveMean`: `Σ v·w / Σ w` over valid, round 2dp; `formatted` 2dp; empty `—`. Equal weights → arithmetic mean. `GRADE` 1–10.

## Actions (`src/features/grading/actions.ts`, `"use server"`, **no in-action auth**)

`submitGradeAction({gradingSessionId,memberId,value,criterion?,weight?,comments?})`; `closeGradingSessionAction(gradingSessionId)`. Returns `{success,...}`; `revalidatePath`. `GradeEntry` calls with `{gradingSessionId,memberId,value}`. `SessionControls` `window.confirm`, `window.print`, `minutesKey`, `Archive key`.

## Components

`GradeEntry`, `LiveAverage`, `SessionControls`. `Panel`,`StatusBadge`,`EmptyState`,`Link`,`Button`. `/gradebook` candidate `tabs`. `/results`. `formatSessionDate` UTC.

## Realtime

**None.** `gradebook.updated`/`gradebook.closed` catalogued + `defense`/`committee` channels but never published. Server `revalidatePath`. `/results` re-fetches. (Compare: realtime [docs](../architecture/realtime.md).)
