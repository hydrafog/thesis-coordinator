"use client";

import React from "react";
import { EmptyState } from "@/core/ui/empty-state";
import { Person } from "@/core/ui/person";
import { StatusBadge } from "@/core/ui/status-badge";
import { formatDateTime } from "@/lib/utils/date";
import type { ProposalView } from "../domain/proposal";
import { proposalStateToBadge } from "../domain/proposal-state";

export interface ProposalListProps {
  proposals: ProposalView[];
  perspective: "student" | "coordinator";
  renderActions?: (proposal: ProposalView) => React.ReactNode;
}

interface ProposalRowProps {
  proposal: ProposalView;
  perspective: ProposalListProps["perspective"];
  renderActions: ProposalListProps["renderActions"];
}

function ProposalRow({
  proposal,
  perspective,
  renderActions,
}: ProposalRowProps) {
  return (
    <article className="record">
      <div className="record__main">
        <Person
          name={
            perspective === "student" ? proposal.title : proposal.studentName
          }
          sub={
            perspective === "student"
              ? proposal.coordinatorName
              : proposal.title
          }
        />
        <div className="cluster">
          {perspective === "coordinator" && (
            <span className="muted">Group {proposal.studyGroup}</span>
          )}
          <span className="muted num">Revision #{proposal.revision}</span>
          <span className="muted">
            Updated {formatDateTime(proposal.updatedAt)}
          </span>
        </div>
        {proposal.lastDecision?.reason && (
          <p className="muted">Decision note: {proposal.lastDecision.reason}</p>
        )}
      </div>
      <div className="record__end">
        <StatusBadge status={proposalStateToBadge(proposal.state)} />
        {renderActions?.(proposal)}
      </div>
    </article>
  );
}

export function ProposalList({
  proposals,
  perspective,
  renderActions,
}: ProposalListProps) {
  if (proposals.length === 0) {
    return (
      <EmptyState
        title="No proposals yet"
        text={
          perspective === "student"
            ? "Choose a coordinator with open places and submit your bachelor thesis topic."
            : "Student topic proposals directed to you will appear here."
        }
      />
    );
  }

  return (
    <div className="records">
      {proposals.map((proposal) => (
        <ProposalRow
          key={proposal.id}
          proposal={proposal}
          perspective={perspective}
          renderActions={renderActions}
        />
      ))}
    </div>
  );
}
