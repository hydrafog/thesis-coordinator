"use client";

import { Button } from "@/core/ui/button";
import { Dialog } from "@/core/ui/dialog";
import type { ProposalView } from "@/features/proposals/domain/proposal";
import { ProposalForm } from "@/features/proposals/presentation/proposal-form";
import { ProposalList } from "@/features/proposals/presentation/proposal-list";
import type { CoordinatorDirectoryState } from "./use-coordinator-directory";

export function ProposalsSection({
  proposals,
  directory,
}: {
  proposals: ProposalView[];
  directory: CoordinatorDirectoryState;
}) {
  return (
    <section className="card">
      <div className="section__head">
        <h2 className="section__label">Your topic proposals</h2>
        <span className="section__count">{proposals.length}</span>
      </div>
      <ProposalList
        proposals={proposals}
        perspective="student"
        renderActions={(proposal) =>
          proposal.state === "CHANGES_REQUESTED" ? (
            <Button
              size="sm"
              variant="primary"
              onClick={() => directory.setRevising(proposal)}
            >
              Revise proposal
            </Button>
          ) : null
        }
      />
    </section>
  );
}

export function ProposeTopicDialog({
  directory,
}: {
  directory: CoordinatorDirectoryState;
}) {
  const { targetCoordinator, setTargetCoordinator } = directory;
  return (
    <Dialog
      open={targetCoordinator !== null}
      onClose={() => setTargetCoordinator(null)}
      title={
        targetCoordinator
          ? `Propose topic to ${targetCoordinator.name}`
          : "Propose topic"
      }
    >
      {targetCoordinator ? (
        <ProposalForm
          mode="create"
          coordinatorId={targetCoordinator.id}
          coordinatorName={targetCoordinator.name}
          onSuccess={directory.handleProposalSent}
          onCancel={() => setTargetCoordinator(null)}
        />
      ) : null}
    </Dialog>
  );
}

export function ReviseProposalDialog({
  directory,
}: {
  directory: CoordinatorDirectoryState;
}) {
  const { revising, setRevising } = directory;
  return (
    <Dialog
      open={revising !== null}
      onClose={() => setRevising(null)}
      title="Revise topic proposal"
    >
      {revising ? (
        <ProposalForm
          mode="revise"
          proposalId={revising.id}
          initialValues={{
            title: revising.title,
            description: revising.description,
            objectives: revising.objectives,
            technologies: revising.technologies,
          }}
          onSuccess={directory.handleProposalRevised}
          onCancel={() => setRevising(null)}
        />
      ) : null}
    </Dialog>
  );
}
