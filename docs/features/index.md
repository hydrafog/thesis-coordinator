# Features overview

Current capabilities, all backed by real Prisma models, server actions, and React components. See [Pages](../development/pages.md) for where each component renders and [Architecture](../architecture/index.md).

## Roles

- **Students**: select a coordinator, submit/revise proposals, track milestones, message supervisor, upload versioned drafts, submit dossier, view results.
- **Coordinators** (5–7 students): receive proposals, decide, review drafts + similarity, set milestones + reminders, submit supervisor report, lock final submission, view gradebook.
- **Committee members**: inspect dossier, enter scores independently, live average.
- **Committee presidents**: as committee member; expected to close sessions (code does not restrict closing to presidents).
- **Secretaries / administrators**: accounts + roles, committees, scheduling, dossier verification, reminders, corrections; staff access.

## Thesis lifecycle

1. Student picks a coordinator with open capacity; submits structured proposal (title, abstract, objectives, technologies).
2. Coordinator approves / rejects / requests changes (reason); approval is atomic vs 5–7 quota; thesis `IN_PROGRESS`; conversation opens; 3 milestones seeded; signed assignment PDF generated; events + email.
3. Supervision: milestones, private messaging (PDF/ZIP), versioned PDF/ZIP drafts, chapter reviews, local similarity, reminders.
4. Coordinator submits supervisor report (PDF) once locked + approved + similarity-accepted; student-owned + staff correction paths.
5. Staff verify defense dossier (4 mandatory items) → `VERIFIED`.
6. Staff assign conflict-free 20-minute slot + committee (verified dossier required).
7. Committee members enter 1–10 scores; weighted mean; session closes when all members graded; `DefenseMinutes` recorded. **No result email, no real PDF stored, no realtime emitted.**

## Supporting capabilities

University-domain Google + demo auth, email verification, plain-text SMTP notifications, private messaging with read receipts + typing + offline email, versioned uploads ≤ `MAX_UPLOAD_BYTES`, chapter annotations, local shingle similarity, committee conflict checks, live gradebook, assignment PDF, audit trail, realtime channels. Mutations validate input, enforce permissions (see [Security gaps](../security-compliance/security.md)), preserve audit. `AuditEvent` trail. `deleteCommitteeAction`, `submitDossierAction`, `supersedeSubmissionAction` are not surfaced in UI.

See feature pages below.
