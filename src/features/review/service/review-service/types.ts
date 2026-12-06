import type { SubmissionView } from "@/features/submissions/service/submission-view";

export type ReviewActionBadge =
  "Needs Review" | "Similarity Pending" | "Ready to Lock" | "Report Done";

export interface ReviewWorkspace {
  theses: Array<{
    id: string;
    title: string;
    studentName: string;
    actionBadge: ReviewActionBadge;
  }>;
  selected: {
    thesisId: string;
    submissions: SubmissionView[];
    blockers: string[];
    report: {
      fileName: string;
      submittedAt: string;
      downloadUrl: string;
    } | null;
  } | null;
}
