# File storage

Binary files live in a single private MinIO-compatible S3 bucket (`MINIO_BUCKET`); PostgreSQL stores ownership, version metadata, SHA-256 checksums, MIME types, byte sizes, and object keys. Allowed uploads are **PDF and ZIP only** (no profile-photo uploads; avatars use DiceBear Thumbs SVGs seeded by display name with initials fallback), capped by `MAX_UPLOAD_BYTES` (default 50 MiB = `52,428,800` bytes). Content signatures (`%PDF-`, `PK\x03\x04`, `PK\x05\x06`) and sanitized filenames (`<=255` chars, no `/`, `\`, `..`, or control chars) are verified before storage.

## Object keys

- `submissions/<thesisId>/<uuid>.(pdf|zip)` — draft and final versions uploaded from `/supervision` (`UploadForm`)
- `messages/<conversationId>/<uuid>.(pdf|zip)` — message attachments uploaded from `/messages` and `/coordinator/messages` (`AttachmentPicker`)
- `reports/<thesisId>/<uuid>.pdf` — advisor reports uploaded from `/students?tab=feedback` (`SupervisorReportForm`)
- `assignments/<thesisId>-<checksum10>.pdf` — generated assignment PDFs linked on `/supervision` and `/defense`
- `minutes/defense-minutes-<slug>-<checksum8>.pdf` — minutes key recorded in PostgreSQL (no binary object stored; see [PDF generation](pdf-generation.md))

Keys satisfy `^[a-z0-9][a-z0-9/_.-]*$` (`<=512` chars, no `..`, `//`, or trailing `/`). `storeFile` computes SHA-256 and checks binary magic headers; `discardFile` removes orphaned objects if a database write fails.

## Upload flow

Multipart uploads hit dedicated Node.js route handlers (`POST /api/submissions`, `POST /api/messages`, `POST /api/supervisor-reports`). `readUploadForm` validates `Content-Length` (`<= maxUploadBytes + 1 MiB`) before buffering, validates file metadata and ownership, stores the object, writes the relational row, and returns `201`.

## Download flow

MinIO is never directly reachable by browsers. `GET /api/files/[...key]` enforces:

1. Active session (`getSessionUser`).
2. `u` query parameter matching the signed-in user id.
3. Valid HMAC-SHA256 signature (`exp`, `sig`) over `key\nuserId\nexp` keyed by `AUTH_SECRET` with 300-second TTL (`DOWNLOAD_URL_TTL_SECONDS = 300`), verified in constant time.
4. Relational ownership check via `findFileAccessContext(key)` and `authorizeFileAccess`.

Responses stream with `Content-Type`, RFC 5987 `Content-Disposition: attachment`, `Cache-Control: private, no-store`, and `X-Content-Type-Options: nosniff`.

| File | Authorized roles |
|---|---|
| Submission version | Thesis student, supervising advisor, administrator, secretary |
| Advisor report (`SupervisorReport`) | Thesis student, supervising advisor, administrator, secretary |
| Message attachment | Conversation participants only (`staffAllowed=false`) |
| Assignment PDF / dossier item | Thesis student, supervising advisor, administrator, secretary |
| Defense minutes key | Not served (no stored object or file-access mapping) |

File contents are never logged, and version numbers are immutable.
