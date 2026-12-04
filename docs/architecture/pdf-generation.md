# PDF generation

Two generated documents exist, both produced **inline** (no background job, no external renderer, no `@react-pdf/renderer`). PDF creation is hand-rolled.

## Signed assignment record

`generateAssignmentPdf` (`src/core/pdf/assignment.tsx`) builds a **hand-rolled raw PDF-1.4** document: single page, 612×792, `/Type1 /BaseFont /Helvetica`, `BT/Tm/Tj` text operators, ASCII-only escaping (`escapePdfText`, non `0x20–0x7E → '?'`, escapes `\ ( )`), word-wrapped at 78 chars, output truncated when `cursorY < 60`, correct `xref`/`trailer`/`startxref`. No images, no multiple pages.

Content: header `BACHELOR THESIS ASSIGNMENT RECORD`, fields Thesis ID, Student, Study Group, Supervisor, Proposal Revision, Thesis Title, `Approved Objectives`, `Official Approval` signature block (`SIGNED ASSIGNMENT RECORD`, approver, UTC timestamp). `AssignmentPdfInput{thesisId, studentName, studentEmail, studyGroup, coordinatorName, thesisTitle, objectives, approvedAt, revision}`.

- SHA-256 `checksum`.
- `fileName = thesis-assignment-<slug>.pdf`.
- `pdfKey = assignments/<thesisId>-<checksum10>.pdf`.
- Stored via `putObject(key, buffer, "application/pdf")`.
- `storeAssignmentRecord` (`src/features/supervision/data/assignment-repository.ts`) upserts a `DefenseFile` and a `DefenseFileItem` of type `APPROVAL_RECORD` (name `Thesis Assignment Record`, `COMPLETE`, `fileKey`), and is called after proposal approval.
- Upload/storage failure is logged (`assignment PDF upload skipped`) and returns `null`; approval is not rolled back. No `AuditEvent` references the PDF.
- `AssignmentDocument` React component is exported for on-screen preview but **not** used to render the PDF.
- Downloadable through `/api/files/...` (it is a `DefenseFileItem`; see [File storage](file-storage.md)).

## Defense minutes

`closeGradingSessionAction` (`src/features/grading/actions.ts`) calls `generateDefenseMinutesDocument` (`src/core/pdf/minutes.tsx`).

**Important current behavior:** `generateDefenseMinutesDocument` returns `{buffer, checksum, pdfKey}` where `buffer` is **plain UTF-8 text, not a real PDF** (`ACADEMIC DEFENSE MINUTES`, candidate/study-group/thesis/coordinator/committee/date/room, `SCORES`, `FINAL AVERAGE … / 10.00`, `STATUS: FINALIZED`). `pdfKey = minutes/defense-minutes-<slug>-<checksum8>.pdf`. The caller uses only `pdfKey` + `checksum`: **`buffer` is discarded, nothing is stored in MinIO, and the key does not point at a stored object.** `DefenseMinutes` records `pdfKey`, `checksum`, `status FINALIZED`. `studyGroup` is hardcoded `"Faculty of Computer Science"`, room falls back `"B204"`. The exported `DefenseMinutesDocument` React component is not rendered. The minutes key is **not** downloadable (`findFileAccessContext` has no `DefenseMinutes` lookup); UI prints the key and offers `window.print()`. No email is sent. `pdfKey` need not resolve to an object.

## Flow

```mermaid
sequenceDiagram
    participant U as Actor
    participant A as App (server action)
    participant P as PostgreSQL
    participant M as MinIO

    U->>A: approve proposal / close grading
    A->>P: commit domain state
    alt assignment record
        A->>M: putObject PDF
        A->>P: upsert DefenseFileItem APPROVAL_RECORD
    else defense minutes
        A->>P: insert DefenseMinutes (key + checksum only)
    end
```

## What is not implemented

No background worker, no retryable generation state, no admin notification on failure, no separate minutes approval step, no result email, no immutable-audit reference for generated files, and no real PDF rendering for minutes. `DefenseMinutesDocument`/`AssignmentDocument` HTML renders are decorative.
