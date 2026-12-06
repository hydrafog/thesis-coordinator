"use client";

import { Dialog } from "@/core/ui/dialog";
import type { ProposalView } from "../domain/proposal";
import { DECISION_META } from "./decision-panel/meta";
import { DecisionButtons, DecisionForm } from "./decision-panel/parts";
import { useDecisionPanel } from "./decision-panel/use-decision-panel";

export interface DecisionPanelProps {
  proposal: ProposalView;
  compact?: boolean;
  onDecided?: () => void;
}

export function DecisionPanel({
  proposal,
  compact = true,
  onDecided,
}: DecisionPanelProps) {
  const panel = useDecisionPanel(proposal, onDecided);

  const canDecide =
    proposal.state === "SUBMITTED" || proposal.state === "CHANGES_REQUESTED";

  if (!canDecide) {
    return null;
  }

  const meta = panel.activeDecision
    ? DECISION_META[panel.activeDecision]
    : null;

  return (
    <>
      <DecisionButtons
        compact={compact}
        canRequestChanges={proposal.state !== "CHANGES_REQUESTED"}
        onOpen={panel.openDialog}
      />

      <Dialog
        open={panel.activeDecision !== null}
        onClose={() => panel.setActiveDecision(null)}
        title={meta?.title ?? "Proposal decision"}
      >
        {meta && (
          <DecisionForm
            proposal={proposal}
            meta={meta}
            activeDecision={panel.activeDecision}
            reason={panel.reason}
            error={panel.error}
            isPending={panel.isPending}
            onReasonChange={panel.setReason}
            onSubmit={panel.handleConfirm}
            onCancel={() => panel.setActiveDecision(null)}
          />
        )}
      </Dialog>
    </>
  );
}
