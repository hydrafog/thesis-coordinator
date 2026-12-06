# Live gradebook

Controlled grading session per defense slot inside `/coordinator/schedule?tab=grading` (`Defense` -> `Grading` tab). Committee members enter 1–10 scores independently, watch the weighted live mean update, and close grading to lock scores and record `DefenseMinutes`. Students see the finalized grade in the `Final grade` section of `/defense` (`Defense & Grade`). **No result email, no stored minutes PDF object, and no gradebook realtime event are emitted.** Feature slice: `src/features/grading`.

## Grading flow

```mermaid
sequenceDiagram
    participant M as Committee member
    participant G as GradingSession
    participant S as Student

    M->>G: submitGradeAction (OPEN)
    G-->>M: live weighted mean (revalidatePath)
    M->>G: closeGradingSessionAction (all members graded)
    G->>G: CLOSED + finalAverage + closedAt
    G->>G: DefenseMinutes FINALIZED (key + checksum only)
    Note over S: /defense shows finalAverage once CLOSED
```

## Model and rules

`GradingSession` belongs 1:1 to a `DefenseSlot`; `GradingState` is `OPEN | CLOSED | ARCHIVED` (the application writes `OPEN` and `CLOSED`); fields include `finalAverage` and `closedAt`. `Grade` rows store `(gradingSessionId, memberId, criterion="general")` with `value` (1.00–10.00), `weight` (default `1.0`), and optional `comments`.

- `gradingRepository.createOrGetSession(slotId)` runs **write-on-read** when `/coordinator/schedule?tab=grading` opens a scheduled slot.
- `computeLiveMean` computes `sum(v * w) / sum(w)` rounded to 2 decimal places over valid 1–10 grades (equal weights produce the arithmetic mean; empty displays `—`).
- `submitGradeAction` validates `1.00–10.00`, ensures the session is open, upserts the grade, and revalidates `/coordinator/schedule` and `/defense`.
- `canCloseGradingSession` requires an open session where **every committee member has at least one valid grade**.
- `closeGradingSessionAction` computes `finalAverage`, closes the session, calls `generateDefenseMinutesDocument`, saves `DefenseMinutes` (`pdfKey`, `checksum`, `FINALIZED`), and revalidates `/coordinator/schedule` and `/defense`.

## Components

- `DefenseTabs` (`/coordinator/schedule`): switches between `Schedule` and `Grading` tabs, provides candidate selector tabs (`?tab=grading&slotId=<id>`), and opens candidate details in the right inspector.
- `GradeEntry`: per-member `1–10` score inputs (`submitGradeAction`).
- `LiveAverage`: pure weighted mean readout (`#grade-average`) and `StatusBadge`.
- `SessionControls`: closes grading behind a Thesara `Dialog` confirmation, displays the finalized minutes archive key, and triggers `window.print()`.
- `/defense` (`Final grade` card): reveals `finalAverage` (`/ 10`) and minutes status once `state === "CLOSED"`.

## Realtime and known gaps

No Socket.IO events are emitted (`gradebook.updated` and `gradebook.closed` are catalogued only); updates rely on `revalidatePath("/coordinator/schedule")` and `revalidatePath("/defense")`. `submitGradeAction` and `closeGradingSessionAction` do not re-check user session, committee membership, or president role inside the server action handler. See [PDF generation](../architecture/pdf-generation.md) and [Security](../security-compliance/security.md).
