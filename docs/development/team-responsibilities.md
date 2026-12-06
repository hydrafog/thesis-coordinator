# Team responsibilities

Divide Thesara implementation across three core workflow packages:

- **Cases 1–3 (Identity, Proposals, Supervision)** cover authentication, email confirmation, profiles, advisor research areas and 5–7 student quotas, topic proposals (`/proposals`), approval decisions (`/students`), assignment PDF generation, milestones (`/supervision`), and deadline reminders.
- **Cases 4–6 (Messaging, Submissions, Review)** cover the real-time Socket.IO server, private messaging (`/messages`, `/coordinator/messages`), authorized MinIO uploads and downloads, versioned draft submissions (`/supervision`), chapter feedback, local similarity checking, final locking, and advisor reports (`/students?tab=feedback`).
- **Cases 7–9 (Defense, Grading, Operations)** cover database schema, CI/CD, deployment, committee and 20-minute slot scheduling (`/committees`, `/admin/schedule`, `/coordinator/schedule`), defense dossier verification (`/dossiers`, `/defense`), live grading (`/coordinator/schedule?tab=grading`), and minutes recording.

Shared infrastructure (`src/core`, `src/styles`, `assets/fonts`), state transitions, authorization, audit events, and schema changes require coordinated review across every affected work package.
