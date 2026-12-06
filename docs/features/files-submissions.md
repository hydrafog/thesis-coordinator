# Files and submissions

Students upload versioned thesis PDFs and ZIP archives against a milestone or as a standalone draft on `/supervision` (`My Thesis`, rendered by `StudentThesisView`). Feature slice: `src/features/submissions`. Each upload creates an immutable `FileVersion` on a `Submission` with sequential version numbers, uploader id, SHA-256 checksum, MIME type, byte size, and server-generated object key. `VersionList` displays uploaded versions in `.resource-row` layout with `FileIcon` (PDF/ZIP/file), `.meta-pills`, signed download links, and advisor feedback cards.

Uploads go to `POST /api/submissions` as multipart form data. The handler rejects oversized `Content-Length` headers before reading the body, and the service validates format, filename, and binary signature before storing to MinIO. A locked final submission stays downloadable to authorized participants and rejects further uploads.

## Locking rule

```mermaid
stateDiagram-v2
    [*] --> Open
    Open --> Locked : advisor locks approved final version
    Locked --> Superseded : administrator correction (reason, audited)
    Superseded --> Locked : new version approved and locked
```

| Action | Actor | Precondition |
|---|---|---|
| Upload version | Thesis owner | Submission is `Open` or `Superseded` |
| Lock | Supervising advisor | Latest version has an approving review (`LockControl` in `/students?tab=feedback`) |
| Supersede | Administrator or secretary | Reason 10–500 chars (`submission.supersede` audit; `supersedeSubmissionAction` is exported and not surfaced in UI) |

Locking and uploading serialize on the submission row so a concurrent upload racing a lock returns `submission_locked`.

## Validation

Checks run in order and return the first failure:

| Check | Rejection |
|---|---|
| Size > `MAX_UPLOAD_BYTES` (50 MiB) | `upload_too_large` |
| Empty file | `validation_failed` |
| Filename empty, >255 chars, containing `/`, `\`, `..`, or control characters | `invalid_filename` |
| Extension or MIME type outside PDF and ZIP allow-list | `unsupported_format` |
| Content bytes do not start with PDF (`%PDF-`) or ZIP (`PK`) signature | `unsupported_format` |
| Uploader is not the thesis owner | `forbidden` |
| Submission is locked | `submission_locked` |

Rejected uploads store nothing. Database write failures after storage remove the orphaned object.

## Components and endpoint

`StudentThesisView`, `UploadForm`, `VersionList` (server-safe, using `FileIcon`), `LockControl`. `POST /api/submissions` accepts `file`, `thesisId`, `submissionId`, `title`, `notes`, `milestoneId`, extracts PDF text (`pdf-parse`, 2M cap) into `FileVersion.extractedText`, logs `submission.version_uploaded`, and revalidates `/supervision` and `/students`.
