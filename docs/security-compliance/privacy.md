# Privacy

Thesis drafts, personal data, grades, messages, reports, and defense records are confidential academic records. Collect only workflow-needed data; restrict access by role and ownership; protect in transit and at rest; apply institution policy.

## Data classes

| Class | Examples | Access |
|---|---|---|
| Identity | Name, institutional email, study group, image, account status, roles, password hash (not exposed) | Self + authorized roles; admins manage accounts |
| Academic | Thesis, proposals, milestones, drafts, reviews, similarity, supervisor report, grades, minutes | Student + assigned staff + (gradebook) committee; students see own result |
| Communication | Messages, attachments | Conversation participants only; offline email contains no message text |
| Defense | Dossier, committee, slots, minutes | Thesis members, committee, staff |
| Operational | Audit events, reminders, realtime payloads | Server; audit not exposed in UI; `milestone.reminder_sent` |

## Data minimization

- Only needed fields; no public storage; no full-record logging; realtime payloads carry ids only; email alerts carry no message text; similarity shows score + top match ratios, never source text or owners.
- `hashedPassword` never returned in profiles; `AccountSummary` strips it.
- No profile-photo storage in this codebase.

## Retention

Retention and deletion are set with the institution. `prisma db` records persist; no automatic deletion implemented in app; orphaned uploaded objects removed on failure; replaced supervisor reports removed; no backup/retention policy committed. Preserve records for academic appeals/audit. See [Backups](../operations/backups.md). Honor applicable privacy obligations. A `pnpm db:seed` is for synthetic data only.

## Transport & storage

TLS at deployment; secure session cookies; `no-store` for private files; `nosniff`; signed short-lived links; private bucket. `AUTH_SECRET` + event token required.
