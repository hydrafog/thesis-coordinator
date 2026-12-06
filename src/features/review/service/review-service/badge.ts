import {
  deriveReviewState,
  SubmissionState,
} from "@/features/submissions/domain/submission";
import type { ReviewActionBadge } from "./types";

interface ThesisBadgeSource {
  supervisorReport: { id: string } | null;
  submissions: Array<{
    state: SubmissionState;
    fileVersions: Array<{ version: number; mimeType: string }>;
    reviews: Array<{
      version: number;
      decision: "APPROVED" | "CHANGES_REQUESTED" | "REJECTED";
      createdAt: Date;
    }>;
    similarityReport: {
      state: string;
      inputVersion: number;
      resolution: string | null;
    } | null;
  }>;
}

type BadgeSubmission = ThesisBadgeSource["submissions"][number];
type BadgeVersion = BadgeSubmission["fileVersions"][number];

function badgeForLatestVersion(
  candidate: BadgeSubmission,
  latest: BadgeVersion,
): ReviewActionBadge {
  const reviewState = deriveReviewState(latest.version, candidate.reviews);
  const similarityAccepted =
    candidate.similarityReport !== null &&
    candidate.similarityReport.state === "COMPLETED" &&
    candidate.similarityReport.inputVersion === latest.version &&
    candidate.similarityReport.resolution === "ACCEPTED";

  if (reviewState !== "approved") {
    return "Needs Review";
  }
  if (latest.mimeType === "application/pdf" && !similarityAccepted) {
    return "Similarity Pending";
  }
  if (candidate.state !== SubmissionState.LOCKED) {
    return "Ready to Lock";
  }
  return "Needs Review";
}

export function deriveThesisActionBadge(
  thesis: ThesisBadgeSource,
): ReviewActionBadge {
  if (thesis.supervisorReport) {
    return "Report Done";
  }

  const locked = thesis.submissions.find(
    (s) => s.state === SubmissionState.LOCKED,
  );
  const candidate = locked ?? thesis.submissions[0] ?? null;
  if (!candidate || candidate.fileVersions.length === 0) {
    return "Needs Review";
  }

  const latest = candidate.fileVersions[0];
  if (!latest) {
    return "Needs Review";
  }
  return badgeForLatestVersion(candidate, latest);
}
