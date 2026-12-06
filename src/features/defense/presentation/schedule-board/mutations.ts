import type { ToastInput } from "@/core/ui/toast";
import {
  reorderDefenseSlotsAction,
  deleteDefenseSlotAction,
} from "../../actions";
import { planSlotMove } from "./helpers";
import type { ScheduleSlotView } from "./types";

export interface SlotMutationContext {
  slots: ScheduleSlotView[];
  slotToDelete: ScheduleSlotView | null;
  refresh: () => void;
  showToast: (input: ToastInput) => void;
  setError: (message: string | null) => void;
  setBusySlotId: (id: string | null) => void;
  setSlotToDelete: (slot: ScheduleSlotView | null) => void;
}

export async function moveSlot(
  ctx: SlotMutationContext,
  daySlots: ScheduleSlotView[],
  dayIndex: number,
  direction: "up" | "down",
) {
  const plan = planSlotMove(ctx.slots, daySlots, dayIndex, direction);
  if (!plan) {
    return;
  }
  const { sourceSlot, reordered } = plan;

  ctx.setError(null);
  ctx.setBusySlotId(sourceSlot.id);
  try {
    const res = await reorderDefenseSlotsAction(reordered.map((s) => s.id));
    if (!res.success) {
      const message = res.error || "Failed to reorder defense slots.";
      ctx.setError(message);
      ctx.showToast({ message, tone: "error" });
    } else {
      ctx.refresh();
    }
  } catch {
    const message = "Unable to reorder defense slots. Please try again.";
    ctx.setError(message);
    ctx.showToast({ message, tone: "error" });
  } finally {
    ctx.setBusySlotId(null);
  }
}

export async function confirmDeleteSlot(ctx: SlotMutationContext) {
  if (!ctx.slotToDelete) {
    return;
  }
  const id = ctx.slotToDelete.id;
  ctx.setError(null);
  ctx.setBusySlotId(id);
  try {
    const res = await deleteDefenseSlotAction(id);
    if (!res.success) {
      const message = res.error || "Failed to delete defense slot.";
      ctx.setError(message);
      ctx.showToast({ message, tone: "error" });
    } else {
      ctx.setSlotToDelete(null);
      ctx.showToast({ message: "Defense slot deleted.", tone: "success" });
      ctx.refresh();
    }
  } catch {
    const message = "Unable to delete defense slot. Please try again.";
    ctx.setError(message);
    ctx.showToast({ message, tone: "error" });
  } finally {
    ctx.setBusySlotId(null);
  }
}
