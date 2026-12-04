# Defense scheduling

Secretaries and administrators assign 20-minute defense slots and committees after the dossier reaches `VERIFIED`. Conflict checks; reorder; no email on publish; realtime `defense.slot.changed` is **not emitted**. Pages `/admin/schedule`, `/committees`, `/coordinator/schedule`, `/defense`, `/gradebook`. Feature `src/features/defense`.

## Scheduling flow

```mermaid
flowchart TD
    A[Dossier VERIFIED] --> B[SlotEditor / SlotScheduleControls]
    B --> C{checkDefenseSlotConflicts}
    C -->|supervisor on own committee| X[Reject]
    C -->|room clash same day + overlap| X
    C -->|committee member clash| X
    C -->|clear| D[create slot +20min, SCHEDULED]
    D --> E[Visible to authorized roles]
```

## Slot invariants

- Exactly **20 minutes** (`DEFENSE_SLOT_DURATION_MINUTES=20`); `calculateSlotEndTime(start,20)`; `endTime=start+20`. `HH:MM` strings; `parseTimeToMinutes`,`formatMinutesToTime`.
- Same-day (UTC date string) **half-open** overlap `sA < eB && sB < eA`.
- Room match case-insensitive; shared `committeeMemberUserIds`; supervisor (`thesisSupervisorUserId`) ∉ own committee; self slot excluded.
- `thesisId` unique; `order` for reordering; `status SCHEDULED` on create; `thesisId`/`committeeId` optional otherwise.
- A slot with a thesis requires `DefenseFile.state===VERIFIED`.
- Committee: ≥1 member, **exactly one `PRESIDENT`**, no duplicate `userId`; `CommitteeMemberRole`. Shared across slots; not 1:1.

## Actions (`src/features/defense/actions.ts`, `"use server"`, **no in-action auth**)

- `createCommitteeAction(name, members)`; `deleteCommitteeAction` (**unused**); `scheduleDefenseSlotAction({thesisId?,committeeId?,date,startTime,room,status?})`; `reorderDefenseSlotsAction(orderedIds)`; `deleteDefenseSlotAction(id)`.
- Page local `CommitteeControls` (`createCommitteeAction`, president + 2 distinct members); `SlotScheduleControls` + `SlotEditor`.
- `revalidatePath`. `SlotScheduleControls` `+ Add 20-min Slot`. `ScheduleBoard` admin move up/down + delete (`window.confirm`).

## Roles

Page access staff `/admin/schedule`,`/committees`; coordinator `/coordinator/schedule` read-only; student `/defense` read-only. **Middleware only**; actions don't re-check role. See [Security gaps](../security-compliance/security.md).

## Components

`ScheduleBoard`, `SlotEditor`, `CommitteeControls`, `SlotScheduleControls`. `ScheduleSlotView`. `Panel`, `Button`, `Icon`, `StatusBadge`, `EmptyState`, `Dialog`.

## Realtime

`defense.slot.changed` is in `REALTIME_EVENTS` + `defense:<id>` channel, **never published**. No socket on schedule pages. `revalidatePath`.
