# Privacy

Thesis drafts, personal profiles, grades, messages, advisor reports, and defense records are confidential academic records. Thesara collects only workflow-required fields, enforces role and ownership access controls, and bundles fonts locally.

## Data classes

| Class | Examples | Access |
|---|---|---|
| Identity | Name, institutional email, study group, account status, roles, password hash (never exposed) | Self and authorized roles; staff manage accounts on `/accounts` |
| Academic | Thesis, proposals, milestones, drafts, chapter feedback, similarity scores, advisor report, grades, minutes | Student, supervising advisor, staff, and (for defense/grading) examination committee; students see only their own finalized outcome on `/defense` |
| Communication | Private messages and PDF/ZIP attachments | Conversation participants only (`staffAllowed=false`); offline email alerts exclude message text |
| Defense | Dossier checklist, committee, 20-minute slot, minutes record | Thesis participants, committee, and staff |
| Operational | Audit events, reminder markers, realtime identifiers | Server and staff `/reports` audit viewer; realtime events carry IDs only |

## Data minimization and external assets

- Only workflow-necessary fields are queried and returned; `hashedPassword` is never serialized into profile or account payloads.
- Similarity checks store and display scores and top match percentages only, never source text or other students' identities, and are hidden from students.
- **Local fonts**: all four font families (`Darker Grotesque`, `IBM Plex Sans`, `Red Hat Display`, `Space Grotesk`) are stored in `assets/fonts/` and bundled via `next/font/local`, eliminating third-party font CDN requests.
- **Avatars**: Thesara does not store uploaded profile photos; `Avatar` (`src/core/ui/avatar.tsx`) requests deterministic DiceBear 9.x Thumbs SVGs seeded exclusively with the user's display name (`encodeURIComponent(name)`, never email addresses or database IDs) and falls back cleanly to a local initials squircle whenever offline or blocked.

## Retention

Retention and deletion schedules are defined by the institution. PostgreSQL rows persist without automatic purging; failed uploads clean up orphaned MinIO objects immediately, and re-uploaded advisor reports delete the replaced object. Preserve records as required for academic appeals and audit. See [Backups](../operations/backups.md). `pnpm db:seed` generates synthetic accounts only.

## Transport and storage

Deploy behind TLS with secure session cookies, `Cache-Control: private, no-store`, `X-Content-Type-Options: nosniff`, short-lived user-bound HMAC download grants, a private MinIO bucket, and strong random `AUTH_SECRET` and `EVENTS_INTERNAL_TOKEN` values.
