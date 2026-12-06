"use client";

import type { InspectorPayload } from "@/core/ui/inspector";
import type { ProposalView } from "@/features/proposals/domain/proposal";
import type { MilestoneView } from "../../domain/milestone";
import { StudentDetailInspector } from "../student-detail-inspector";

export function buildProposalInspector({
  proposal,
  milestones,
  onDecided,
  onAddDeadline,
}: {
  proposal: ProposalView;
  milestones: MilestoneView[];
  onDecided: () => void;
  onAddDeadline: (thesisId: string) => void;
}): InspectorPayload {
  const studentMilestones = milestones.filter(
    (m) => m.thesisId === proposal.thesisId,
  );
  return {
    id: `proposal:${proposal.id}`,
    title: proposal.title,
    subtitle: `${proposal.studentName}${proposal.studyGroup ? `, Group ${proposal.studyGroup}` : ""}`,
    body: (
      <StudentDetailInspector
        proposal={proposal}
        milestones={studentMilestones}
        onDecided={onDecided}
        onAddDeadline={onAddDeadline}
      />
    ),
  };
}
