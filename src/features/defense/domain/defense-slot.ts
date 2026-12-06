import { SlotStatus } from "@prisma/client";

export { SlotStatus };

export const DEFENSE_SLOT_DURATION_MINUTES = 20;

export interface DefenseSlotDomain {
  id: string;
  thesisId: string | null;
  committeeId: string | null;
  date: Date;
  startTime: string;
  endTime: string;
  durationMinutes: number;
  room: string;
  status: SlotStatus;
  order: number;
}

export function parseTimeToMinutes(time: string): number {
  const parts = time.split(":");
  const hours = parseInt(parts[0] ?? "", 10);
  const minutes = parseInt(parts[1] ?? "", 10);
  if (
    isNaN(hours) ||
    isNaN(minutes) ||
    hours < 0 ||
    hours > 23 ||
    minutes < 0 ||
    minutes > 59
  ) {
    throw new Error(`Invalid time format: ${time}. Expected HH:MM.`);
  }
  return hours * 60 + minutes;
}

export function formatMinutesToTime(totalMinutes: number): string {
  const normalized = totalMinutes % (24 * 60);
  const hours = Math.floor(normalized / 60);
  const minutes = normalized % 60;
  return `${String(hours).padStart(2, "0")}:${String(minutes).padStart(2, "0")}`;
}

export function calculateSlotEndTime(
  startTime: string,
  durationMinutes: number = DEFENSE_SLOT_DURATION_MINUTES,
): string {
  const startMinutes = parseTimeToMinutes(startTime);
  const endMinutes = startMinutes + durationMinutes;
  return formatMinutesToTime(endMinutes);
}

export function doTimeIntervalsOverlap(
  startA: string,
  endA: string,
  startB: string,
  endB: string,
): boolean {
  const sA = parseTimeToMinutes(startA);
  const eA = parseTimeToMinutes(endA);
  const sB = parseTimeToMinutes(startB);
  const eB = parseTimeToMinutes(endB);
  return sA < eB && sB < eA;
}

export type ConflictField = "room" | "committee" | "time" | "thesis";

export interface ConflictDetail {
  field: ConflictField;
  reason: string;
  conflictingSlotId?: string;
}

export interface ConflictCheckParams {
  date: Date;
  startTime: string;
  endTime: string;
  room: string;
  committeeId: string | null;
  committeeMemberUserIds: string[];
  thesisId?: string | null;
  thesisSupervisorUserId?: string | null;
  existingSlots: Array<{
    id: string;
    room: string;
    date: Date;
    startTime: string;
    endTime: string;
    committeeId: string | null;
    committeeMemberUserIds: string[];
    thesisId?: string | null;
  }>;
  currentSlotId?: string;
}

export interface ConflictCheckResult {
  hasConflict: boolean;
  reasons: string[];
  details: ConflictDetail[];
}

type ExistingSlot = ConflictCheckParams["existingSlots"][number];

function supervisorConflicts(params: ConflictCheckParams): ConflictDetail[] {
  if (
    params.thesisSupervisorUserId &&
    params.committeeMemberUserIds.includes(params.thesisSupervisorUserId)
  ) {
    const reason =
      "Supervisor conflict: A supervisor cannot serve on their own student's defense committee.";
    return [
      {
        field: "committee",
        reason,
      },
    ];
  }
  return [];
}

function thesisConflicts(
  params: ConflictCheckParams,
  slot: ExistingSlot,
): ConflictDetail[] {
  if (params.thesisId && slot.thesisId && slot.thesisId === params.thesisId) {
    const reason = `Thesis conflict: This thesis is already scheduled in slot ${slot.id} (${slot.startTime}–${slot.endTime}).`;
    return [
      {
        field: "thesis",
        reason,
        conflictingSlotId: slot.id,
      },
    ];
  }
  return [];
}

function timeOverlapConflicts(
  params: ConflictCheckParams,
  slot: ExistingSlot,
): ConflictDetail[] {
  const found: ConflictDetail[] = [];
  const overlaps = doTimeIntervalsOverlap(
    params.startTime,
    params.endTime,
    slot.startTime,
    slot.endTime,
  );

  if (!overlaps) {
    return found;
  }

  if (slot.room.toLowerCase().trim() === params.room.toLowerCase().trim()) {
    const reason = `Room conflict: Room ${params.room} is already booked from ${slot.startTime} to ${slot.endTime}.`;
    found.push({
      field: "room",
      reason,
      conflictingSlotId: slot.id,
    });
  }

  const memberOverlap = params.committeeMemberUserIds.filter((mId) =>
    slot.committeeMemberUserIds.includes(mId),
  );
  if (memberOverlap.length > 0) {
    const reason = `Committee overlap: One or more committee members are already assigned to another slot from ${slot.startTime} to ${slot.endTime}.`;
    found.push({
      field: "committee",
      reason,
      conflictingSlotId: slot.id,
    });
  }

  return found;
}

export function checkDefenseSlotConflicts(
  params: ConflictCheckParams,
): ConflictCheckResult {
  const details: ConflictDetail[] = [];
  const targetDateStr = params.date.toISOString().slice(0, 10);

  details.push(...supervisorConflicts(params));

  for (const slot of params.existingSlots) {
    if (params.currentSlotId && slot.id === params.currentSlotId) {
      continue;
    }

    details.push(...thesisConflicts(params, slot));

    const slotDateStr = slot.date.toISOString().slice(0, 10);
    if (slotDateStr !== targetDateStr) {
      continue;
    }

    details.push(...timeOverlapConflicts(params, slot));
  }

  const reasons = details.map((detail) => detail.reason);

  return {
    hasConflict: reasons.length > 0,
    reasons,
    details,
  };
}
