import { getAppUrl } from "@/core/config/app-config";
import { publishEvent } from "@/core/events/bus";
import { EVENT_CHANNELS, REALTIME_EVENTS } from "@/core/events/channels";
import { proposalDecisionNotice } from "@/core/mail/templates";
import { sendMail } from "@/core/mail/transport";
import { storeAssignmentRecord } from "@/features/supervision/data/assignment-repository";
import type { DecisionCommitResult } from "../data/proposal-repository";

export async function publishProposalDecision(
  committed: DecisionCommitResult,
): Promise<void> {
  await publishEvent({
    channel: EVENT_CHANNELS.thesis(committed.thesisId),
    event: REALTIME_EVENTS.PROPOSAL_DECIDED,
    payload: {
      proposalId: committed.proposalId,
      thesisId: committed.thesisId,
      decision: committed.decision,
      reason: committed.reason,
      revision: committed.revision,
    },
  });
}

export async function recordApprovalEffects(
  committed: DecisionCommitResult,
): Promise<void> {
  await storeAssignmentRecord({
    thesisId: committed.thesisId,
    studentName: committed.studentName,
    studentEmail: committed.studentEmail,
    studyGroup: committed.studyGroup,
    coordinatorName: committed.coordinatorName,
    thesisTitle: committed.thesisTitle,
    objectives: committed.objectives,
    approvedAt: committed.decidedAt,
    revision: committed.revision,
  });

  await publishEvent({
    channel: EVENT_CHANNELS.coordinator(committed.coordinatorId),
    event: REALTIME_EVENTS.CAPACITY_CHANGED,
    payload: {
      coordinatorId: committed.coordinatorId,
      quota: committed.quota,
      acceptedCount: committed.acceptedCount,
      remainingCapacity: Math.max(0, committed.quota - committed.acceptedCount),
    },
  });
}

export async function notifyStudentOfDecision(
  committed: DecisionCommitResult,
): Promise<void> {
  const decisionKey =
    committed.decision === "APPROVED"
      ? "approved"
      : committed.decision === "CHANGES_REQUESTED"
        ? "changes_requested"
        : "rejected";

  const mail = proposalDecisionNotice({
    studentName: committed.studentName,
    coordinatorName: committed.coordinatorName,
    thesisTitle: committed.thesisTitle,
    decision: decisionKey,
    reason: committed.reason,
    link:
      committed.decision === "APPROVED"
        ? `${getAppUrl()}/supervision`
        : `${getAppUrl()}/proposals`,
  });
  await sendMail({
    to: committed.studentEmail,
    subject: mail.subject,
    text: mail.text,
  });
}
