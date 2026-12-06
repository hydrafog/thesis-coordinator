"use client";

import React from "react";
import type { ProposalView } from "@/features/proposals/domain/proposal";
import type { SupervisedThesisOption } from "../domain/assignment";
import type { MilestoneView } from "../domain/milestone";
import { useStudentTable } from "./student-table/use-student-table";
import {
  AddDeadlineDialog,
  FeedbackView,
  RosterView,
  StudentTableTabs,
} from "./student-table/views";

export interface StudentTableProps {
  proposals: ProposalView[];
  milestones: MilestoneView[];
  supervisedTheses: SupervisedThesisOption[];
  quota: number;
  acceptedCount: number;
  initialTab?: "roster" | "feedback";
  initialProposalId?: string | null;
  feedbackContent?: React.ReactNode;
}

export function StudentTable(props: StudentTableProps) {
  const {
    proposals,
    milestones,
    supervisedTheses,
    quota,
    acceptedCount,
    initialTab = "roster",
    feedbackContent,
  } = props;
  const table = useStudentTable(props);

  return (
    <div className="stack">
      <StudentTableTabs
        initialTab={initialTab}
        acceptedCount={acceptedCount}
        quota={quota}
      />

      {initialTab === "feedback" ? (
        <FeedbackView
          feedbackContent={feedbackContent}
          milestones={milestones}
          canAdd={supervisedTheses.length > 0}
          table={table}
        />
      ) : (
        <RosterView
          proposals={proposals}
          milestones={milestones}
          table={table}
        />
      )}

      <AddDeadlineDialog theses={supervisedTheses} table={table} />
    </div>
  );
}
