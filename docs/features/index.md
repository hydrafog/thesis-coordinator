# Features overview

Current Thesara capabilities, all backed by Prisma models, server actions, and React components. See [Pages](../development/pages.md) for where each component renders and [Architecture](../architecture/index.md).

## Roles

In the UI, `UserRole.COORDINATOR` displays as **Advisor**.

- **Students**: browse advisors (`/proposals`), submit and revise proposals, track milestones and upload drafts (`/supervision`), message their advisor (`/messages`), and inspect defense readiness, slot details, and final grade (`/defense`).
- **Advisors** (5–7 students): monitor activity from `Home` (`/overview`), decide proposals, review drafts, run similarity checks, set milestones, send reminders, lock final submissions, and upload advisor reports (`/students`), message students (`/coordinator/messages`), and view defense schedule and committee grading (`/coordinator/schedule`).
- **Committee members**: inspect candidate dossiers, enter 1–10 scores independently, and monitor the live average in `/coordinator/schedule?tab=grading`.
- **Committee presidents**: same as committee members, plus closing grading sessions (code does not restrict closing to presidents).
- **Secretaries and administrators**: accounts and roles (`/accounts`), committees (`/committees`), defense schedule (`/admin/schedule`), dossier verification (`/dossiers`), and reports (`/reports`).

## Thesis lifecycle

1. Student picks an advisor with open capacity on `/proposals` and submits a structured proposal (title, description, objectives, technologies).
2. Advisor opens the proposal in `/students` and clicks `Approve`, `Ask for edits`, or `Reject` (with reason); approval is atomic against the 5–7 quota, sets thesis `IN_PROGRESS`, opens the private conversation, seeds 3 milestones, generates the signed assignment PDF, emits events, and emails the student.
3. Supervision continues in `/supervision` (student) and `/students?tab=feedback` (advisor): interactive milestone tree with `BrailleBar`, private messaging with PDF/ZIP attachments, versioned drafts, chapter feedback annotations, local similarity checks, and deadline reminders.
4. Advisor uploads the advisor report (PDF) in `/students?tab=feedback` once the final submission is locked, approved, and similarity-accepted.
5. Staff verify the 4 mandatory items in `/dossiers` -> `VERIFIED`.
6. Staff assign a conflict-free 20-minute slot and committee in `/admin/schedule`.
7. Committee members enter 1–10 scores in `/coordinator/schedule?tab=grading`; closing records `finalAverage` and `DefenseMinutes`, and the student views the finalized outcome on `/defense`. **No result email, no stored minutes PDF object, and no gradebook realtime event are emitted.**

## Supporting capabilities

University-domain Google OAuth and optional demo sign-in, email verification, plain-text SMTP notifications, right-panel Settings inspector (`themeMode`, `textSize`, `zoom`), private messaging with read receipts, typing indicators, and offline email alerts, versioned uploads `<= MAX_UPLOAD_BYTES`, chapter annotations, local shingle similarity, committee conflict checks, assignment PDF generation, audit trail (`AuditEvent`), and realtime channels. `deleteCommitteeAction`, `submitDossierAction`, and `supersedeSubmissionAction` are exported but not surfaced in the UI.
