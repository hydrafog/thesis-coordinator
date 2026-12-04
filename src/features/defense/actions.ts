"use server";

import { revalidatePath } from "next/cache";
import { CommitteeMemberRole, SlotStatus, UserRole } from "@prisma/client";
import { requireRole, requireUser } from "@/core/auth/guards";
import { prisma } from "@/core/db/prisma";
import { publishEvent } from "@/core/events/bus";
import { EVENT_CHANNELS, REALTIME_EVENTS } from "@/core/events/channels";
import { committeeRepository } from "./data/committee-repository";
import { slotRepository } from "./data/slot-repository";
import { dossierRepository } from "./data/dossier-repository";
import {
  calculateSlotEndTime,
  checkDefenseSlotConflicts,
  type ConflictDetail,
} from "./domain/defense-slot";
import {
  transitionDossierState,
  DossierState,
  DossierItemType,
  ItemStatus,
} from "./domain/defense-file";

const STAFF_ROLES: UserRole[] = [UserRole.ADMINISTRATOR, UserRole.SECRETARY];

async function publishSlotChanged(payload: {
  action: "scheduled" | "reordered" | "deleted";
  slotId?: string;
  slotIds?: string[];
  committeeId?: string | null;
  thesisId?: string | null;
  actorId: string;
}) {
  const channels = new Set<string>();
  if (payload.slotId) {
    channels.add(EVENT_CHANNELS.defense(payload.slotId));
  }
  if (payload.slotIds) {
    for (const id of payload.slotIds) {
      channels.add(EVENT_CHANNELS.defense(id));
    }
  }
  if (payload.committeeId) {
    channels.add(EVENT_CHANNELS.committee(payload.committeeId));
  }
  if (payload.thesisId) {
    channels.add(EVENT_CHANNELS.thesis(payload.thesisId));
  }

  await Promise.all(
    Array.from(channels).map((channel) =>
      publishEvent({
        channel,
        event: REALTIME_EVENTS.DEFENSE_SLOT_CHANGED,
        payload,
        excludeUserId: payload.actorId,
      }),
    ),
  );
}

export async function createCommitteeAction(
  name: string,
  members: Array<{ userId: string; role: CommitteeMemberRole }>,
) {
  try {
    const user = await requireUser();
    requireRole(user, ...STAFF_ROLES);

    if (!name.trim()) {
      return { success: false, error: "Committee name is required." };
    }
    if (!members.length) {
      return { success: false, error: "At least one member is required." };
    }
    const presidents = members.filter(
      (m) => m.role === CommitteeMemberRole.PRESIDENT,
    );
    if (presidents.length !== 1) {
      return {
        success: false,
        error: "Committee must have exactly one president.",
      };
    }

    const committee = await committeeRepository.create(name.trim(), members);
    revalidatePath("/committees");
    revalidatePath("/admin/schedule");
    return { success: true, committee };
  } catch (error) {
    return {
      success: false,
      error:
        error instanceof Error ? error.message : "Failed to create committee.",
    };
  }
}

export async function deleteCommitteeAction(id: string) {
  try {
    const user = await requireUser();
    requireRole(user, ...STAFF_ROLES);

    const slotCount = await prisma.defenseSlot.count({
      where: { committeeId: id },
    });
    if (slotCount > 0) {
      return {
        success: false,
        error:
          "Cannot delete a committee that still has scheduled defense slots.",
      };
    }

    await committeeRepository.delete(id);
    revalidatePath("/committees");
    revalidatePath("/admin/schedule");
    return { success: true };
  } catch (error) {
    return {
      success: false,
      error:
        error instanceof Error ? error.message : "Failed to delete committee.",
    };
  }
}

export async function scheduleDefenseSlotAction(params: {
  thesisId?: string;
  committeeId?: string;
  date: string;
  startTime: string;
  room: string;
  status?: SlotStatus;
}): Promise<{
  success: boolean;
  slot?: Awaited<ReturnType<typeof slotRepository.create>>;
  error?: string;
  conflicts?: string[];
  conflictDetails?: ConflictDetail[];
}> {
  try {
    const user = await requireUser();
    requireRole(user, ...STAFF_ROLES);

    const slotDate = new Date(params.date);
    const endTime = calculateSlotEndTime(params.startTime, 20);

    let thesisSupervisorUserId: string | null = null;
    if (params.thesisId) {
      const dossier = await dossierRepository.findByThesisId(params.thesisId);
      if (!dossier || dossier.state !== DossierState.VERIFIED) {
        const reason =
          "Cannot schedule defense slot: Student's defense dossier must be VERIFIED before scheduling.";
        return {
          success: false,
          error: reason,
          conflictDetails: [{ field: "thesis", reason }],
        };
      }
      thesisSupervisorUserId = dossier.thesis?.coordinator?.user?.id ?? null;
    }

    let committeeMemberUserIds: string[] = [];
    if (params.committeeId) {
      const committee = await committeeRepository.findById(params.committeeId);
      if (committee) {
        committeeMemberUserIds = committee.members.map((m) => m.userId);
      }
    }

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

    const conflictResult = checkDefenseSlotConflicts({
      date: slotDate,
      startTime: params.startTime,
      endTime,
      room: params.room,
      committeeId: params.committeeId ?? null,
      committeeMemberUserIds,
      thesisId: params.thesisId ?? null,
      thesisSupervisorUserId,
      existingSlots: existingSlotDtos,
    });

    if (conflictResult.hasConflict) {
      return {
        success: false,
        error: conflictResult.reasons.join(" "),
        conflicts: conflictResult.reasons,
        conflictDetails: conflictResult.details,
      };
    }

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
      actorId: user.id,
    });

    revalidatePath("/admin/schedule");
    revalidatePath("/coordinator/schedule");
    revalidatePath("/defense");
    revalidatePath("/committees");
    return { success: true, slot };
  } catch (error) {
    return {
      success: false,
      error:
        error instanceof Error ? error.message : "Failed to schedule slot.",
    };
  }
}

export async function reorderDefenseSlotsAction(orderedIds: string[]) {
  try {
    const user = await requireUser();
    requireRole(user, ...STAFF_ROLES);

    await slotRepository.reorder(orderedIds);

    await publishSlotChanged({
      action: "reordered",
      slotIds: orderedIds,
      actorId: user.id,
    });

    revalidatePath("/admin/schedule");
    revalidatePath("/coordinator/schedule");
    revalidatePath("/defense");
    return { success: true };
  } catch (error) {
    return {
      success: false,
      error:
        error instanceof Error ? error.message : "Failed to reorder slots.",
    };
  }
}

export async function deleteDefenseSlotAction(id: string) {
  try {
    const user = await requireUser();
    requireRole(user, ...STAFF_ROLES);

    const existing = await slotRepository.findById(id);
    await slotRepository.delete(id);

    await publishSlotChanged({
      action: "deleted",
      slotId: id,
      committeeId: existing?.committeeId ?? null,
      thesisId: existing?.thesisId ?? null,
      actorId: user.id,
    });

    revalidatePath("/admin/schedule");
    revalidatePath("/coordinator/schedule");
    revalidatePath("/defense");
    revalidatePath("/committees");
    return { success: true };
  } catch (error) {
    return {
      success: false,
      error: error instanceof Error ? error.message : "Failed to delete slot.",
    };
  }
}

export async function submitDossierAction(thesisId: string) {
  try {
    const user = await requireUser();

    const thesis = await prisma.thesis.findFirst({
      where: {
        id: thesisId,
        student: { userId: user.id },
      },
      select: { id: true },
    });

    if (!thesis) {
      return {
        success: false,
        error: "You can only submit your own defense dossier.",
      };
    }

    const dossier = await dossierRepository.createOrGet(thesisId);
    const transition = transitionDossierState(dossier.state, "SUBMIT");
    if (transition.error) {
      return { success: false, error: transition.error };
    }

    const updated = await dossierRepository.updateState(
      dossier.id,
      transition.newState,
    );
    revalidatePath("/dossiers");
    revalidatePath("/defense");
    return { success: true, dossier: updated };
  } catch (error) {
    return {
      success: false,
      error:
        error instanceof Error ? error.message : "Failed to submit dossier.",
    };
  }
}

export async function verifyDossierAction(dossierId: string) {
  try {
    const user = await requireUser();
    requireRole(user, ...STAFF_ROLES);

    const dossier = await dossierRepository.findById(dossierId);
    if (!dossier) {
      return { success: false, error: "Dossier not found." };
    }

    const transition = transitionDossierState(dossier.state, "VERIFY", {
      items: dossier.items,
    });
    if (transition.error) {
      return { success: false, error: transition.error };
    }

    const updated = await dossierRepository.updateState(
      dossier.id,
      transition.newState,
      null,
      new Date(),
    );
    revalidatePath("/dossiers");
    revalidatePath("/defense");
    revalidatePath("/admin/schedule");
    return { success: true, dossier: updated };
  } catch (error) {
    return {
      success: false,
      error:
        error instanceof Error ? error.message : "Failed to verify dossier.",
    };
  }
}

export async function returnDossierAction(dossierId: string, feedback: string) {
  try {
    const user = await requireUser();
    requireRole(user, ...STAFF_ROLES);

    const dossier = await dossierRepository.findById(dossierId);
    if (!dossier) {
      return { success: false, error: "Dossier not found." };
    }

    const transition = transitionDossierState(dossier.state, "RETURN", {
      feedback,
    });
    if (transition.error) {
      return { success: false, error: transition.error };
    }

    const updated = await dossierRepository.updateState(
      dossier.id,
      transition.newState,
      feedback,
      null,
    );
    revalidatePath("/dossiers");
    revalidatePath("/defense");
    return { success: true, dossier: updated };
  } catch (error) {
    return {
      success: false,
      error:
        error instanceof Error ? error.message : "Failed to return dossier.",
    };
  }
}

export async function updateDossierItemStatusAction(
  defenseFileId: string,
  type: DossierItemType,
  status: ItemStatus,
  fileKey?: string | null,
) {
  try {
    const user = await requireUser();
    requireRole(user, ...STAFF_ROLES);

    const item = await dossierRepository.updateItemStatus(
      defenseFileId,
      type,
      status,
      fileKey,
    );
    revalidatePath("/dossiers");
    revalidatePath("/defense");
    return { success: true, item };
  } catch (error) {
    return {
      success: false,
      error:
        error instanceof Error
          ? error.message
          : "Failed to update item status.",
    };
  }
}
