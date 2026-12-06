"use server";

import { revalidatePath } from "next/cache";
import { requireUser } from "@/core/auth/guards";
import { REALTIME_EVENTS } from "@/core/events/channels";
import { loadClosableSession, loadGradableSession } from "./actions/checks";
import {
  loadLiveMean,
  markThesisDefended,
  publishGradebookEvent,
  storeMinutesPdf,
} from "./actions/effects";
import { buildSessionMinutes } from "./actions/minutes";
import { gradingRepository } from "./data/grading-repository";
import { minutesRepository } from "./data/minutes-repository";
import { computeLiveMean } from "./domain/grading-session";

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

    const checked = await loadGradableSession(actor, params);
    if (!checked.ok) {
      return { success: false, error: checked.error };
    }
    const { session } = checked;

    const grade = await gradingRepository.upsertGrade({
      ...params,
      memberId: actor.id,
    });
    const liveMean = await loadLiveMean(params.gradingSessionId);

    await publishGradebookEvent(session, REALTIME_EVENTS.GRADEBOOK_UPDATED, {
      gradingSessionId: session.id,
      defenseSlotId: session.defenseSlotId,
    });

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

    const checked = await loadClosableSession(actor, gradingSessionId);
    if (!checked.ok) {
      return { success: false, error: checked.error };
    }
    const { session, committeeMembers } = checked;

    const { average } = computeLiveMean(
      session.grades.map((g) => ({ value: g.value, weight: g.weight })),
    );

    const closed = await gradingRepository.closeSession(session.id, average);

    const doc = buildSessionMinutes(session, committeeMembers, average);

    await storeMinutesPdf(doc);

    const minutes = await minutesRepository.saveMinutes({
      gradingSessionId: session.id,
      pdfKey: doc.pdfKey,
      checksum: doc.checksum,
    });

    await markThesisDefended(session);

    await publishGradebookEvent(session, REALTIME_EVENTS.GRADEBOOK_CLOSED, {
      gradingSessionId: session.id,
      defenseSlotId: session.defenseSlotId,
      finalAverage: average,
    });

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
