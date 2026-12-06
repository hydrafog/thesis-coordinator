# Approval and deadlines

Advisors decide proposals with a recorded reason inside the `/students` right inspector (`StudentDetailInspector`), with atomic quota enforcement and automatic assignment PDF generation. Milestones track thesis deadlines with `BrailleBar` progress readouts and SMTP reminders across a 7-day window with 24-hour deduplication. Pages: `/overview`, `/students` (`Requests & Students` and `Chapter Feedback & Deadlines` tabs), and `/supervision`. Features: `proposals`, `supervision`, `defense`.

## Approval

See [Topic proposal](topic-proposal.md). `decideProposalAction` requires `COORDINATOR` or `ADMINISTRATOR` and runs `decideProposalAtomic` (`assertDecisionReason`). Approval creates the assignment PDF, private conversation, and 3 starter milestones (`+21`, `+45`, and `+65` days), emits realtime events, sends email, and writes `proposal.decided`.

## Milestones and deadlines

`Milestone`: `thesisId`, optional `proposalId`, `title` (3–120 chars), optional `description` (`<=500`), `dueAt`, `state PENDING|COMPLETED`, `completedAt`. `classifyMilestoneUrgency` computes `completed | overdue | due-soon (<=3d) | upcoming`.

- **Student view** (`/supervision` -> `StudentThesisView`): renders overall milestone completion in `BrailleBar` and interactive `.tree-list` checkboxes in `MilestoneList` (`canToggle`).
- **Advisor view** (`/students?tab=feedback` -> `StudentFeedbackPanel`): displays `BrailleBar`, full milestone list (`canToggle`, `canDelete`, `showStudent`), `DeadlineForm` modal (`createMilestoneAction`), and manual reminder dispatch (`dispatchRemindersAction`).
- **Advisor home** (`/overview`): highlights upcoming deadlines using `DateChip`.

Actions: `createMilestoneAction` (`COORDINATOR`/`ADMINISTRATOR`/`SECRETARY`), `toggleMilestoneAction` (thesis member or staff), `deleteMilestoneAction`. Mutations revalidate `/students`, `/overview`, and `/supervision`.

## Reminders

`dispatchDueMilestoneReminders` (`DEFAULT_REMINDER_WINDOW_DAYS = 7`) scans `PENDING` milestones with `dueAt <= now + 7d` (optionally scoped to one advisor), skips entries with a `milestone.reminder_sent` audit event in the last 24 hours, sends `milestoneReminderNotice` to the student, and records `milestone.reminder_sent`.

- `POST /api/reminders/dispatch`: accepts `Bearer EVENTS_INTERNAL_TOKEN` (for external schedulers) or an authenticated staff/advisor session.
- `dispatchRemindersAction`: triggered directly from `/students?tab=feedback`.

## Components

`StudentTable`, `StudentDetailInspector`, `StudentFeedbackPanel`, `StudentThesisView`, `DecisionPanel`, `MilestoneList`, `DeadlineForm`, `BrailleBar`, `DateChip`, `StatusBadge`.
