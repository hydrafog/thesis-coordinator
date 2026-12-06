# PDF generation

Thesara generates two workflow documents inline inside server actions without a background worker or external PDF engine.

## Signed assignment record

`generateAssignmentPdf` (`src/core/pdf/assignment.tsx`) produces a hand-rolled PDF-1.4 single-page document (612x792, `/Helvetica`, ASCII-safe escaping, 78-character line wrapping, valid `xref`/`trailer`/`startxref`) containing Thesis ID, Student, Study Group, Supervisor/Advisor, Proposal Revision, Thesis Title, Approved Objectives, and the Official Approval block.

- SHA-256 `checksum`, filename `thesis-assignment-<slug>.pdf`, object key `assignments/<thesisId>-<checksum10>.pdf`.
- Uploaded via `putObject(key, buffer, "application/pdf")` and persisted by `storeAssignmentRecord` as a `COMPLETE` `DefenseFileItem` of type `APPROVAL_RECORD` on proposal approval.
- Storage errors log safely and return `null` without rolling back approval.
- Accessible via signed `/api/files/...` download links inside Student `/supervision` (`Uploaded files` inspector) and `/defense` (`Required before defense` checklist), as well as Admin `/dossiers`.

## Defense minutes

`closeGradingSessionAction` (`src/features/grading/actions.ts`, triggered from `/coordinator/schedule?tab=grading` via `SessionControls`) calls `generateDefenseMinutesDocument` (`src/core/pdf/minutes.tsx`).

**Current behavior**: `generateDefenseMinutesDocument` returns `{buffer, checksum, pdfKey}` where `buffer` is plain UTF-8 text (`ACADEMIC DEFENSE MINUTES`, candidate, thesis, advisor, committee, date, room, scores, final average, `STATUS: FINALIZED`) and `pdfKey` is `minutes/defense-minutes-<slug>-<checksum8>.pdf`. The action persists `pdfKey`, `checksum`, and `status: FINALIZED` in `DefenseMinutes` without storing `buffer` in MinIO. `SessionControls` on `/coordinator/schedule?tab=grading` displays the finalized minutes archive key and triggers browser printing (`window.print()`); Student `/defense` displays the finalized grade and minutes status once closed.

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

## Staff CSV/PDF reports

`/reports` links to `/api/reports/schedule` and `/api/reports/grades` for staff schedule and grade sheet exports in CSV or PDF format.

## Not implemented

There is no background worker, retryable PDF job queue, binary MinIO storage for defense minutes, or automated result notification email.
