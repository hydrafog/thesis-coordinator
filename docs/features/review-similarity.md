# Review and similarity

The supervising advisor reviews student drafts, runs local similarity checks, locks the approved final version, and uploads the advisor report inside `/students?tab=feedback` (`Chapter Feedback & Deadlines`, rendered by `StudentFeedbackPanel`). Feature slice: `src/features/review`.

Each review targets the latest version of an unlocked submission and records a decision (`APPROVED`, `CHANGES_REQUESTED`, `REJECTED`), optional summary comments, and up to 30 anchored annotations (`chapter`, optional `page`, optional `quote`, `comment`). Reviews are append-only so students retain full feedback history on `/supervision`. Decisions other than approval require either feedback comments or at least one annotation.

A similarity check compares the latest PDF version against the latest version of every submission from other theses. PDF text extracted at upload (`pdf-parse`) is cached on `FileVersion.extractedText`. The `SimilarityStrategy` interface decouples the algorithm from the service; the shipped `local-shingle-containment` strategy splits normalized text into 5-word shingles and reports the percentage found across the corpus.

## Similarity pipeline

```mermaid
flowchart LR
    A[Latest PDF version] --> B[Strategy adapter]
    B --> C[local-shingle-containment]
    C --> D[Score + metadata]
    D --> E[SimilarityReport]
    E --> F[Advisor resolution]
    F --> G[Advisor report]
```

Similarity reports store scores and top match percentages only; source documents and their owners are never disclosed, and students do not view similarity reports. `SimilarityReport` renders for any latest version, while running a check requires a PDF file.

## Report fields

| Field | Description |
|---|---|
| `provider` | Strategy identifier (`local-shingle-containment`) |
| `metadata` | Algorithm version, shingle size, corpus size, top match ratios |
| `score` | Percentage of submission shingles found in other theses (0–100) |
| `inputVersion` | Version analyzed (a newer upload marks the report stale) |
| `state` | `PENDING`, `COMPLETED`, `FAILED` |
| `resolution` | `ACCEPTED` or `REJECTED`, plus notes (notes required for `REJECTED`) |

Re-running similarity resets the report and clears any previous resolution. Unreadable or near-empty PDFs finish in `FAILED` with a reason.

## Components and actions

`StudentFeedbackPanel`, `VersionList`, `ChapterAnnotator` (`createReviewAction`), `SimilarityReport` (`runSimilarityAction`, `resolveSimilarityAction`), `LockControl` (`lockSubmissionAction`), and `SupervisorReportForm` (`POST /api/supervisor-reports`). All mutations revalidate `/students` and `/supervision`.

## Advisor report

The advisor uploads the final advisor report (PDF, optional summary `<=1000` chars) once the thesis has a locked final submission whose latest version carries both an approving review and a completed, `ACCEPTED` similarity check for that same version. Before all preconditions hold, `supervisorReportBlockers` lists what remains. Re-uploading replaces the previous PDF and deletes the old object, logging `supervisor_report.submitted`.
