import { SlotStatus } from "@prisma/client";
import { committeeRepository } from "../data/committee-repository";
import { slotRepository } from "../data/slot-repository";
import { dossierRepository } from "../data/dossier-repository";
import {
  checkDefenseSlotConflicts,
  type ConflictDetail,
} from "../domain/defense-slot";
import { DossierState } from "../domain/defense-file";
import { publishSlotChanged } from "./shared";

export type ScheduleSlotParams = {
  thesisId?: string;
  committeeId?: string;
  date: string;
  startTime: string;
  room: string;
  status?: SlotStatus;
};

export type ScheduleSlotResult = {
  success: boolean;
  slot?: Awaited<ReturnType<typeof slotRepository.create>>;
  error?: string;
  conflicts?: string[];
  conflictDetails?: ConflictDetail[];
};

interface SlotTiming {
  params: ScheduleSlotParams;
  slotDate: Date;
  endTime: string;
}

async function loadThesisSupervisor(
  thesisId: string | undefined,
): Promise<{ userId: string | null; failure?: ScheduleSlotResult }> {
  if (!thesisId) {
    return { userId: null };
  }
  const dossier = await dossierRepository.findByThesisId(thesisId);
  if (!dossier || dossier.state !== DossierState.VERIFIED) {
    const reason =
      "Cannot schedule defense slot: Student's defense dossier must be VERIFIED before scheduling.";
    return {
      userId: null,
      failure: {
        success: false,
        error: reason,
        conflictDetails: [{ field: "thesis", reason }],
      },
    };
  }
  return { userId: dossier.thesis?.coordinator?.user?.id ?? null };
}

async function loadCommitteeMemberUserIds(
  committeeId: string | undefined,
): Promise<string[]> {
  if (!committeeId) {
    return [];
  }
  const committee = await committeeRepository.findById(committeeId);
  if (!committee) {
    return [];
  }
  return committee.members.map((m) => m.userId);
}

async function checkScheduleConflicts(
  input: SlotTiming & {
    thesisSupervisorUserId: string | null;
    committeeMemberUserIds: string[];
  },
) {
  const { params, slotDate, endTime } = input;
  const existingSlots = await slotRepository.findByDate(slotDate);
  const existingSlotDtos = existingSlots.map((s) => ({
    id: s.id,
    room: s.room,
    date: s.date,
    startTime: s.startTime,
    endTime: s.endTime,
    committeeId: s.committeeId,
    thesisId: s.thesisId,
    committeeMemberUserIds: s.committee
      ? s.committee.members.map((m) => m.userId)
      : [],
  }));

  return checkDefenseSlotConflicts({
    date: slotDate,
    startTime: params.startTime,
    endTime,
    room: params.room,
    committeeId: params.committeeId ?? null,
    committeeMemberUserIds: input.committeeMemberUserIds,
    thesisId: params.thesisId ?? null,
    thesisSupervisorUserId: input.thesisSupervisorUserId,
    existingSlots: existingSlotDtos,
  });
}

export async function findScheduleBlock(
  input: SlotTiming,
): Promise<ScheduleSlotResult | null> {
  const { params } = input;
  const supervisor = await loadThesisSupervisor(params.thesisId);
  if (supervisor.failure) {
    return supervisor.failure;
  }

  const committeeMemberUserIds = await loadCommitteeMemberUserIds(
    params.committeeId,
  );

  const conflictResult = await checkScheduleConflicts({
    ...input,
    thesisSupervisorUserId: supervisor.userId,
    committeeMemberUserIds,
  });

  if (conflictResult.hasConflict) {
    return {
      success: false,
      error: conflictResult.reasons.join(" "),
      conflicts: conflictResult.reasons,
      conflictDetails: conflictResult.details,
    };
  }

  return null;
}

export async function createScheduledSlot(
  input: SlotTiming & { actorId: string },
) {
  const { params, slotDate, endTime } = input;
  const slot = await slotRepository.create({
    thesisId: params.thesisId,
    committeeId: params.committeeId,
    date: slotDate,
    startTime: params.startTime,
    endTime,
    room: params.room,
    status: params.status ?? SlotStatus.SCHEDULED,
  });

  await publishSlotChanged({
    action: "scheduled",
    slotId: slot.id,
    committeeId: slot.committeeId,
    thesisId: slot.thesisId,
    actorId: input.actorId,
  });

  return slot;
}
