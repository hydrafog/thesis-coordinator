"use server";

import { revalidatePath } from "next/cache";
import { ThesisStatus } from "@prisma/client";
import { requireUser } from "@/core/auth/guards";
import { prisma } from "@/core/db/prisma";
import { publishEvent } from "@/core/events/bus";
import { EVENT_CHANNELS, REALTIME_EVENTS } from "@/core/events/channels";
import { errorContext, logger } from "@/core/logging/logger";
import { generateDefenseMinutesDocument } from "@/core/pdf/minutes";
import { putObject } from "@/core/storage/minio";
import {
  canActorCloseSession,
  canActorSubmitGrade,
  gradingRepository,
} from "./data/grading-repository";
import { minutesRepository } from "./data/minutes-repository";
import { validateGradeValue } from "./domain/grade";
import {
  computeLiveMean,
  canCloseGradingSession,
  GradingState,
} from "./domain/grading-session";

export async function submitGradeAction(params: {
  gradingSessionId: string;
  memberId: string;
  value: number;
  criterion?: string;
  weight?: number;
  comments?: string;
}) {
  try {
    const actor = await requireUser();

    const validation = validateGradeValue(params.value);
    if (!validation.valid) {
      return { success: false, error: validation.error };
    }

    const session = await gradingRepository.findSessionById(
      params.gradingSessionId,
    );
    if (!session) {
      return { success: false, error: "Grading session not found." };
    }

    if (session.state === GradingState.CLOSED) {
      return {
        success: false,
        error: "Grading session is closed. Grades are locked.",
      };
    }

    const committeeMembers = session.defenseSlot?.committee?.members ?? [];
    const authCheck = canActorSubmitGrade(
      actor.id,
      params.memberId,
      committeeMembers,
    );
    if (!authCheck.allowed) {
      return { success: false, error: authCheck.reason ?? "Forbidden." };
    }

    const grade = await gradingRepository.upsertGrade({
      ...params,
      memberId: actor.id,
    });
    const updatedSession = await gradingRepository.findSessionById(
      params.gradingSessionId,
    );
    const liveMean = computeLiveMean(
      (updatedSession?.grades ?? []).map((g) => ({
        value: g.value,
        weight: g.weight,
      })),
    );

    const payload = {
      gradingSessionId: session.id,
      defenseSlotId: session.defenseSlotId,
    };
    await publishEvent({
      channel: EVENT_CHANNELS.defense(session.defenseSlotId),
      event: REALTIME_EVENTS.GRADEBOOK_UPDATED,
      payload,
    });
    if (session.defenseSlot?.committeeId) {
      await publishEvent({
        channel: EVENT_CHANNELS.committee(session.defenseSlot.committeeId),
        event: REALTIME_EVENTS.GRADEBOOK_UPDATED,
        payload,
      });
    }

    revalidatePath("/coordinator/schedule");
    revalidatePath("/defense");
    return { success: true, grade, liveMean };
  } catch (error) {
    return {
      success: false,
      error: error instanceof Error ? error.message : "Failed to save grade.",
    };
  }
}

export async function closeGradingSessionAction(gradingSessionId: string) {
  try {
    const actor = await requireUser();

    const session = await gradingRepository.findSessionById(gradingSessionId);
    if (!session) {
      return { success: false, error: "Grading session not found." };
    }

    if (session.state === GradingState.CLOSED) {
      return { success: false, error: "Grading session is already closed." };
    }

    const committeeMembers = session.defenseSlot?.committee?.members ?? [];
    const authCheck = canActorCloseSession(actor, committeeMembers);
    if (!authCheck.allowed) {
      return { success: false, error: authCheck.reason ?? "Forbidden." };
    }

    const expectedMemberIds = committeeMembers.map((m) => m.userId);

    const closeCheck = canCloseGradingSession(
      {
        id: session.id,
        defenseSlotId: session.defenseSlotId,
        state: session.state,
        finalAverage: session.finalAverage,
        closedAt: session.closedAt,
        grades: session.grades.map((g) => ({
          id: g.id,
          gradingSessionId: g.gradingSessionId,
          memberId: g.memberId,
          criterion: g.criterion,
          value: g.value,
          weight: g.weight,
          comments: g.comments,
        })),
      },
      expectedMemberIds,
    );

    if (!closeCheck.canClose) {
      return { success: false, error: closeCheck.reason };
    }

    const { average } = computeLiveMean(
      session.grades.map((g) => ({ value: g.value, weight: g.weight })),
    );

    const closed = await gradingRepository.closeSession(session.id, average);

    const scores = session.grades.map((g) => {
      const member = committeeMembers.find((m) => m.userId === g.memberId);
      return {
        memberName:
          member?.user?.name ?? member?.user?.email ?? "Committee Member",
        role: member?.role ?? "MEMBER",
        criterion: g.criterion,
        score: g.value,
        weight: g.weight,
      };
    });

    const studentUser = session.defenseSlot?.thesis?.student?.user;
    const coordinatorUser = session.defenseSlot?.thesis?.coordinator?.user;

    const doc = generateDefenseMinutesDocument({
      gradingSessionId: session.id,
      studentName: studentUser?.name ?? studentUser?.email ?? "Candidate",
      studyGroup:
        session.defenseSlot?.thesis?.student?.studyGroup ?? "Unassigned",
      thesisTitle: session.defenseSlot?.thesis?.title ?? "Bachelor Thesis",
      coordinatorName: coordinatorUser?.name ?? "Supervisor",
      committeeName:
        session.defenseSlot?.committee?.name ?? "Examination Committee",
      defenseDate: session.defenseSlot?.date ?? new Date(),
      room: session.defenseSlot?.room ?? "Unassigned",
      scores,
      finalAverage: average,
    });

    try {
      await putObject(doc.pdfKey, doc.buffer, "application/pdf");
    } catch (uploadError) {
      logger.warn("failed to store defense minutes pdf in object storage", {
        pdfKey: doc.pdfKey,
        ...errorContext(uploadError),
      });
    }

    const minutes = await minutesRepository.saveMinutes({
      gradingSessionId: session.id,
      pdfKey: doc.pdfKey,
      checksum: doc.checksum,
    });

    if (session.defenseSlot?.thesisId) {
      await prisma.thesis.update({
        where: { id: session.defenseSlot.thesisId },
        data: { status: ThesisStatus.DEFENDED },
      });
    }

    const payload = {
      gradingSessionId: session.id,
      defenseSlotId: session.defenseSlotId,
      finalAverage: average,
    };
    await publishEvent({
      channel: EVENT_CHANNELS.defense(session.defenseSlotId),
      event: REALTIME_EVENTS.GRADEBOOK_CLOSED,
      payload,
    });
    if (session.defenseSlot?.committeeId) {
      await publishEvent({
        channel: EVENT_CHANNELS.committee(session.defenseSlot.committeeId),
        event: REALTIME_EVENTS.GRADEBOOK_CLOSED,
        payload,
      });
    }

    revalidatePath("/coordinator/schedule");
    revalidatePath("/defense");
    return {
      success: true,
      session: closed,
      minutes,
      average,
    };
  } catch (error) {
    return {
      success: false,
      error:
        error instanceof Error ? error.message : "Failed to close session.",
    };
  }
}
