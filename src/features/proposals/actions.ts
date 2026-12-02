"use server";

import { revalidatePath } from "next/cache";
import { UserRole } from "@prisma/client";
import { requireRole, requireUser } from "@/core/auth/guards";
import { getAppUrl } from "@/core/config/app-config";
import { runAction, type ActionResult } from "@/core/errors/mapper";
import { publishEvent } from "@/core/events/bus";
import { EVENT_CHANNELS, REALTIME_EVENTS } from "@/core/events/channels";
import {
  proposalDecisionNotice,
  proposalSubmittedAlert,
} from "@/core/mail/templates";
import { sendMail } from "@/core/mail/transport";
import { storeAssignmentRecord } from "@/features/supervision/data/assignment-repository";
import { parseInput } from "@/lib/validation/schemas";
import {
  decideProposalAtomic,
  reviseExistingProposal,
  submitNewProposal,
} from "./data/proposal-repository";
import {
  decideProposalSchema,
  reviseProposalSchema,
  submitProposalSchema,
} from "./domain/proposal";

export async function submitProposalAction(
  input: unknown,
): Promise<ActionResult<{ proposalId: string; thesisId: string }>> {
  return runAction(async () => {
    const user = await requireUser();
    requireRole(user, UserRole.STUDENT, UserRole.ADMINISTRATOR);
    const parsed = parseInput(submitProposalSchema, input);
    const created = await submitNewProposal(user.id, parsed);

    await publishEvent({
      channel: EVENT_CHANNELS.coordinator(created.coordinatorId),
      event: REALTIME_EVENTS.PROPOSAL_DECIDED,
      payload: {
        proposalId: created.proposalId,
        thesisId: created.thesisId,
        state: "SUBMITTED",
      },
    });

    const mail = proposalSubmittedAlert({
      coordinatorName: created.coordinatorName,
      studentName: created.studentName,
      thesisTitle: created.title,
      link: `${getAppUrl()}/students`,
    });
    await sendMail({
      to: created.coordinatorEmail,
      subject: mail.subject,
      text: mail.text,
    });

    revalidatePath("/proposals");
    revalidatePath("/overview");
    revalidatePath("/students");
    return { proposalId: created.proposalId, thesisId: created.thesisId };
  });
}

export async function reviseProposalAction(
  input: unknown,
): Promise<ActionResult<{ proposalId: string }>> {
  return runAction(async () => {
    const user = await requireUser();
    requireRole(user, UserRole.STUDENT, UserRole.ADMINISTRATOR);
    const parsed = parseInput(reviseProposalSchema, input);
    const updated = await reviseExistingProposal(user.id, parsed);

    await publishEvent({
      channel: EVENT_CHANNELS.thesis(updated.thesisId),
      event: REALTIME_EVENTS.PROPOSAL_DECIDED,
      payload: {
        proposalId: updated.proposalId,
        thesisId: updated.thesisId,
        state: "SUBMITTED",
      },
    });

    const mail = proposalSubmittedAlert({
      coordinatorName: updated.coordinatorName,
      studentName: updated.studentName,
      thesisTitle: updated.title,
      link: `${getAppUrl()}/students`,
    });
    await sendMail({
      to: updated.coordinatorEmail,
      subject: mail.subject,
      text: mail.text,
    });

    revalidatePath("/proposals");
    revalidatePath("/overview");
    revalidatePath("/students");
    return { proposalId: updated.proposalId };
  });
}

export async function decideProposalAction(
  input: unknown,
): Promise<ActionResult<{ proposalId: string; decision: string }>> {
  return runAction(async () => {
    const user = await requireUser();
    requireRole(user, UserRole.COORDINATOR, UserRole.ADMINISTRATOR);
    const parsed = parseInput(decideProposalSchema, input);
    const committed = await decideProposalAtomic(user.id, parsed);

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

    if (committed.decision === "APPROVED") {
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
          remainingCapacity: Math.max(
            0,
            committed.quota - committed.acceptedCount,
          ),
        },
      });
    }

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

    revalidatePath("/students");
    revalidatePath("/overview");
    revalidatePath("/proposals");
    revalidatePath("/supervision");
    return { proposalId: committed.proposalId, decision: committed.decision };
  });
}
