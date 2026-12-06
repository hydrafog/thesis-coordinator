# Defense scheduling

Secretaries and administrators assign 20-minute defense slots and examination committees once a student's defense dossier reaches `VERIFIED`. Conflict checks run on date, room, committee members, and supervisor exclusion. Realtime `defense.slot.changed` is catalogued and not emitted. Pages: `/admin/schedule`, `/committees`, `/coordinator/schedule` (`Defense` -> `Schedule` tab), and `/defense` (`Defense & Grade`). Feature slice: `src/features/defense`.

## Scheduling flow

```mermaid
flowchart TD
    A[Dossier VERIFIED] --> B[SlotEditor / SlotScheduleControls]
    B --> C{checkDefenseSlotConflicts}
    C -->|advisor on own student committee| X[Reject]
    C -->|room clash same day + overlap| X
    C -->|committee member clash| X
    C -->|clear| D[Create 20-minute SCHEDULED slot]
    D --> E[Visible on /admin/schedule, /coordinator/schedule, /defense]
```

## Slot invariants

- Every slot is exactly **20 minutes** (`DEFENSE_SLOT_DURATION_MINUTES = 20`); `endTime = calculateSlotEndTime(start, 20)` in `HH:MM` format.
- Same-day (UTC date) half-open overlap check: `sA < eB && sB < eA`.
- Room comparison is case-insensitive; committee members cannot double-book; a thesis advisor (`thesisSupervisorUserId`) cannot sit on their own student's committee.
- `thesisId` is unique across slots; attaching a thesis requires `DefenseFile.state === "VERIFIED"`.
- A committee has `>=1` member, **exactly one `PRESIDENT`**, and unique `userId` rows; committees are shared across multiple slots.

## Actions (`src/features/defense/actions.ts`, `"use server"`, no in-action auth)

- `createCommitteeAction(name, members)`, `deleteCommitteeAction` (exported, not surfaced in UI), `scheduleDefenseSlotAction`, `reorderDefenseSlotsAction`, `deleteDefenseSlotAction`.
- Local admin controls: `CommitteeControls` (`/committees`) and `SlotScheduleControls` + `SlotEditor` (`/admin/schedule`).
- `ScheduleBoard` links advisors and committee members directly to `/coordinator/schedule?tab=grading&slotId=<id>` and offers admin reorder/delete controls on `/admin/schedule`.

## Roles and components

- Staff (`/admin/schedule`, `/committees`): manage committees and slots.
- Advisors and Committee members (`/coordinator/schedule` -> `DefenseTabs` `Schedule` tab): view published slots, inspect committee rosters in the right inspector, and jump to `Grading`.
- Students (`/defense` -> `Defense time & room`): read-only view of their assigned slot, room, and committee.

Components: `DefenseTabs`, `ScheduleBoard`, `SlotEditor`, `CommitteeControls`, `SlotScheduleControls`.

**Known gap**: scheduling actions rely on middleware rather than in-action authorization checks. See [Security](../security-compliance/security.md).
