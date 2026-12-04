# Approval and deadlines

Coordinators decide proposals with a recorded reason; approval is atomic vs quota; generated assignment PDF. Milestones track deadlines; reminders are sent by SMTP with a 7-day window and 24h de-dup. Real pages `/students`, `/supervision`, `/overview`. Features `proposals`, `supervision`, `defense`.

## Approval

See [Topic proposal](topic-proposal.md). `decideProposalAction` COORDINATOR|ADMIN; `decideProposalAtomic`. `assertDecisionReason`. Assignment PDF + conversation + milestones on approval. Events + email. `proposal.decided` audit.

## Milestones (`MilestoneList`, `StudentTable`, `DeadlineForm`)

`Milestone`: `thesisId`, optional `proposalId`, `title` 3–120, `description?` ≤500, `dueAt`, `state PENDING|COMPLETED`, `completedAt`. `createMilestoneSchema`. `classifyMilestoneUrgency` `completed|overdue|due-soon(≤3d)|upcoming`; `daysUntilDue`. `DateChip`.

Actions: `createMilestoneAction` (COORDINATOR/ADMIN/SECRETARY; coordinator-or-staff ownership), `toggleMilestoneAction` (thesis member or staff), `deleteMilestoneAction`. `revalidatePath` `/students`,`/overview`,`/supervision`. On approval 3 seeded milestones (+21/+45/+65 days).

`DeadlineForm` renders inside `StudentTable` `Dialog`; `MilestoneList` `canToggle`/`canDelete`. Student `/supervision` `canToggle`.

## Reminders

`dispatchDueMilestoneReminders` (`DEFAULT_REMINDER_WINDOW_DAYS=7`): `PENDING`, `dueAt ≤ now+7d`, optional coordinator scope; skip if `milestone.reminder_sent` audit in last 24h; `milestoneReminderNotice` email to student; writes `milestone.reminder_sent`. `{scanned,sent,skipped}`.

- `POST /api/reminders/dispatch`: `Bearer EVENTS_INTERNAL_TOKEN` **or** ADMINISTRATOR|SECRETARY|COORDINATOR (coordinator scoped). Public route. External scheduler.
- `dispatchRemindersAction`: COORDINATOR/ADMIN/SECRETARY; staff unscoped.

No per-milestone reminder scheduling or mark-notified field beyond audit. No result email.

## Components

`DecisionPanel`, `ProposalList`, `MilestoneList`, `DeadlineForm`, `DateChip`, `StatusBadge`. `milestoneReminderNotice`, `proposalDecisionNotice`, `proposalSubmittedAlert`.
