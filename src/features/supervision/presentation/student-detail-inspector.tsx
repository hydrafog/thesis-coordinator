"use client";

import React from "react";
import Link from "next/link";
import { Button } from "@/core/ui/button";
import { Icon } from "@/core/ui/icon";
import { BrailleBar } from "@/core/ui/progress";
import { StatusBadge } from "@/core/ui/status-badge";
import type { ProposalView } from "@/features/proposals/domain/proposal";
import { proposalStateToBadge } from "@/features/proposals/domain/proposal-state";
import { DecisionPanel } from "@/features/proposals/presentation/decision-panel";
import { formatDateTime } from "@/lib/utils/date";
import type { MilestoneView } from "../domain/milestone";
import { MilestoneList } from "./milestone-list";

export interface StudentDetailInspectorProps {
  proposal: ProposalView;
  milestones: MilestoneView[];
  onDecided: () => void;
  onAddDeadline: (thesisId: string) => void;
}

export function StudentDetailInspector({
  proposal,
  milestones,
  onDecided,
  onAddDeadline,
}: StudentDetailInspectorProps) {
  const isOpen =
    proposal.state === "SUBMITTED" || proposal.state === "CHANGES_REQUESTED";
  const doneCount = milestones.filter((m) => m.state === "COMPLETED").length;

  return (
    <div className="stack">
      <div className="section">
        <div className="split">
          <StatusBadge status={proposalStateToBadge(proposal.state)} />
          <span className="mono muted">
            Updated {formatDateTime(proposal.updatedAt)}
          </span>
        </div>

        <div className="kv">
          <div className="kv__row">
            <span className="kv__key">Description</span>
            <p className="kv__value kv__value--prose">{proposal.description}</p>
          </div>
          {proposal.objectives ? (
            <div className="kv__row">
              <span className="kv__key">Objectives</span>
              <p className="kv__value kv__value--prose">
                {proposal.objectives}
              </p>
            </div>
          ) : null}
          {proposal.technologies ? (
            <div className="kv__row">
              <span className="kv__key">Tools or methods</span>
              <span className="kv__value mono">{proposal.technologies}</span>
            </div>
          ) : null}
        </div>
      </div>

      {isOpen ? (
        <div className="section">
          <DecisionPanel
            proposal={proposal}
            compact={false}
            onDecided={onDecided}
          />
        </div>
      ) : proposal.state === "APPROVED" ? (
        <div className="cluster">
          <Link
            className="btn btn--primary btn--sm"
            href="/coordinator/messages"
          >
            <Icon name="chat-1-line" small />
            <span>Message student</span>
          </Link>
          {proposal.thesisId ? (
            <>
              <Link
                className="btn btn--sm"
                href={`/students?tab=feedback&thesisId=${encodeURIComponent(proposal.thesisId)}`}
              >
                Review drafts
              </Link>
              <Button
                size="sm"
                icon={<Icon name="add-line" small />}
                onClick={() => onAddDeadline(proposal.thesisId)}
              >
                Add deadline
              </Button>
            </>
          ) : null}
        </div>
      ) : null}

      {proposal.state === "APPROVED" ? (
        <div className="section">
          <div className="split">
            <h3 className="section__label">Milestones</h3>
            <span className="mono muted">
              {doneCount} of {milestones.length}
            </span>
          </div>
          {milestones.length > 0 ? (
            <BrailleBar
              label="Student milestones"
              value={doneCount}
              max={milestones.length}
            />
          ) : null}
          <MilestoneList milestones={milestones} canToggle variant="tree" />
        </div>
      ) : null}
    </div>
  );
}
