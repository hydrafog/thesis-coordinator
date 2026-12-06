"use client";

import React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Button } from "@/core/ui/button";
import { EmptyState } from "@/core/ui/empty-state";
import { Icon } from "@/core/ui/icon";
import { useInspector } from "@/core/ui/inspector";
import { Person } from "@/core/ui/person";
import { StatusBadge } from "@/core/ui/status-badge";
import type { ProposalView } from "@/features/proposals/domain/proposal";
import { proposalStateToBadge } from "@/features/proposals/domain/proposal-state";
import type { MilestoneView } from "@/features/supervision/domain/milestone";
import { buildProposalInspector } from "@/features/supervision/presentation/student/table/inspector";
import { AdvisorTopbarTriggers } from "@/features/supervision/presentation/student/topbar-triggers";

export function OverviewClientRequests({
  proposals,
  pending,
  milestones,
}: {
  proposals: ProposalView[];
  pending: ProposalView[];
  milestones: MilestoneView[];
}) {
  const router = useRouter();
  const { openInspector, closeInspector } = useInspector();

  function handleInspect(proposal: ProposalView) {
    openInspector(
      buildProposalInspector({
        proposal,
        milestones,
        onDecided: () => {
          closeInspector();
          router.refresh();
        },
        onAddDeadline: () => {
          closeInspector();
          router.push("/students?tab=feedback");
        },
      }),
    );
  }

  return (
    <>
      <AdvisorTopbarTriggers proposals={proposals} milestones={milestones} />

      <section className="card">
        <div className="section__head">
          <h2 className="section__label">Requests awaiting decision</h2>
          <Link className="btn btn--sm" href="/students">
            Open My Students
          </Link>
        </div>

        {pending.length === 0 ? (
          <EmptyState
            title="No requests waiting for a decision"
            text="New student topic requests appear here when submitted."
          />
        ) : (
          <div className="records">
            {pending.map((proposal) => (
              <article key={proposal.id} className="record">
                <div className="record__main">
                  <Person name={proposal.studentName} sub={proposal.title} />
                </div>
                <div className="record__end">
                  <StatusBadge status={proposalStateToBadge(proposal.state)} />
                  <Button
                    size="sm"
                    icon={<Icon name="layout-rightbar-open-line" small />}
                    onClick={() => handleInspect(proposal)}
                  >
                    View details
                  </Button>
                </div>
              </article>
            ))}
          </div>
        )}
      </section>
    </>
  );
}
