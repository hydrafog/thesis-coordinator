# File storage

Binary files are stored in a single private MinIO-compatible bucket (`MINIO_BUCKET`); PostgreSQL stores ownership, version, checksum, MIME type, size, and key. Uploads are **PDF or ZIP only** (no profile-photo storage in this codebase despite older docs), limited by `MAX_UPLOAD_BYTES` (default 50 MiB = 52,428,800). Content signature is verified (`%PDF-`, `PK\x03\x04`, `PK\x05\x06`). Filename must be non-empty, ≤255 chars, no `/`, `\`, `..`, no control chars. Server-generated keys; user filename kept only as metadata.

## Objects

- `submissions/<thesisId>/<uuid>.(pdf|zip)` — draft/final versions
- `messages/<conversationId>/<uuid>.(pdf|zip)` — message attachments
- `reports/<thesisId>/<uuid>.pdf` — supervisor reports
- `assignments/<thesisId>-<checksum10>.pdf` — generated assignment records
- `minutes/defense-minutes-<slug>-<checksum8>.pdf` — minutes key; **no object is actually stored** (see [PDF generation](pdf-generation.md))

Keys match `^[a-z0-9][a-z0-9/_.-]*$`, ≤512, no `..`, no `//`, no trailing `/`. `storeFile` computes SHA-256; `assertContentMatchesFormat`. `discardFile` removes orphans on failure and logs.

## Upload flow

Uploads go through API route handlers (`POST /api/submissions`, `POST /api/messages`, `POST /api/supervisor-reports`) as multipart form data, not server actions. `readUploadForm` rejects a missing/invalid `Content-Length`, or declared size > `maxUploadBytes + 1 MiB`, before reading the body. Then size/type/name/signature + ownership are validated, object stored, database row inserted; on database failure the object is removed. Returns `201`.

## Download flow

MinIO is not exposed to browsers. `GET /api/files/[...key]` requires:

1. A session (`getSessionUser`).
2. `u` query = current user id.
3. `exp` (unix seconds) + `sig`: HMAC-SHA256 over `key\nuserId\nexp`, keyed `AUTH_SECRET`, constant-time compared. `DOWNLOAD_URL_TTL_SECONDS = 300`. `createDownloadUrl` issues `/api/files/<key>?u&exp&sig`.
4. `findFileAccessContext(key)` + `authorizeFileAccess`: allow if requester is in `memberUserIds`, or `staffAllowed && (ADMINISTRATOR|SECRETARY)`; else `forbidden`. Unknown key → `not_found`.

`findFileAccessContext` resolves `FileVersion`, `SupervisorReport`, message `Attachment`, `DefenseFileItem`. Response: streamed, `Content-Type`, `Content-Disposition: attachment` (RFC 5987 `filename*` + safe fallback), `Cache-Control: private, no-store`, `X-Content-Type-Options: nosniff`. It is **not** a MinIO presigned URL.

| File | Who may download |
|---|---|
| Submission version | Thesis student, thesis coordinator, administrator, secretary |
| Supervisor report | Thesis student, thesis coordinator, administrator, secretary |
| Message attachment | Conversation participants only (`staffAllowed=false`) |
| Assignment PDF / dossier item | Thesis student, thesis coordinator, administrator, secretary |
| Defense minutes key | not served (no stored object, no access mapping) |

File contents are never logged. Version numbers are immutable.
