"use server";

import { revalidatePath } from "next/cache";
import { CommitteeMemberRole } from "@prisma/client";
import { requireRole, requireUser } from "@/core/auth/guards";
import { prisma } from "@/core/db/prisma";
import { committeeRepository } from "./data/committee-repository";
import { slotRepository } from "./data/slot-repository";
import { calculateSlotEndTime } from "./domain/defense-slot";
import { STAFF_ROLES, publishSlotChanged } from "./actions/shared";
import {
  createScheduledSlot,
  findScheduleBlock,
  type ScheduleSlotParams,
  type ScheduleSlotResult,
} from "./actions/schedule";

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

export async function scheduleDefenseSlotAction(
  params: ScheduleSlotParams,
): Promise<ScheduleSlotResult> {
  try {
    const user = await requireUser();
    requireRole(user, ...STAFF_ROLES);

    const slotDate = new Date(params.date);
    const endTime = calculateSlotEndTime(params.startTime, 20);

    const blocked = await findScheduleBlock({ params, slotDate, endTime });
    if (blocked) {
      return blocked;
    }

    const slot = await createScheduledSlot({
      params,
      slotDate,
      endTime,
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
