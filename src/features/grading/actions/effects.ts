import { ThesisStatus } from "@prisma/client";
import { prisma } from "@/core/db/prisma";
import { publishEvent } from "@/core/events/bus";
import { EVENT_CHANNELS, type RealtimeEventName } from "@/core/events/channels";
import { errorContext, logger } from "@/core/logging/logger";
import { putObject } from "@/core/storage/minio";
import type { GradingSessionRecord } from "./checks";
import { gradingRepository } from "../data/grading-repository";
import { computeLiveMean } from "../domain/grading-session";

export async function loadLiveMean(gradingSessionId: string) {
  const updatedSession =
    await gradingRepository.findSessionById(gradingSessionId);
  return computeLiveMean(
    (updatedSession?.grades ?? []).map((g) => ({
      value: g.value,
      weight: g.weight,
    })),
  );
}

export async function publishGradebookEvent(
  session: GradingSessionRecord,
  event: RealtimeEventName,
  payload: object,
): Promise<void> {
  await publishEvent({
    channel: EVENT_CHANNELS.defense(session.defenseSlotId),
    event,
    payload,
  });
  if (session.defenseSlot?.committeeId) {
    await publishEvent({
      channel: EVENT_CHANNELS.committee(session.defenseSlot.committeeId),
      event,
      payload,
    });
  }
}

export async function storeMinutesPdf(doc: {
  pdfKey: string;
  buffer: Buffer;
}): Promise<void> {
  try {
    await putObject(doc.pdfKey, doc.buffer, "application/pdf");
  } catch (uploadError) {
    logger.warn("failed to store defense minutes pdf in object storage", {
      pdfKey: doc.pdfKey,
      ...errorContext(uploadError),
    });
  }
}

export async function markThesisDefended(
  session: GradingSessionRecord,
): Promise<void> {
  if (session.defenseSlot?.thesisId) {
    await prisma.thesis.update({
      where: { id: session.defenseSlot.thesisId },
      data: { status: ThesisStatus.DEFENDED },
    });
  }
}
