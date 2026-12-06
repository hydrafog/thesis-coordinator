import type { StatusKey } from "@/core/ui/status-badge";
import type { ScheduleSlotView } from "./types";

export interface ScheduleFilterCriteria {
  currentUserId?: string;
  scope: "mine" | "all";
  dateFilter: string;
  roomFilter: string;
}

export function formatAgendaDate(dateStr: string): string {
  const parsed = new Date(`${dateStr}T00:00:00Z`);
  if (Number.isNaN(parsed.getTime())) {
    return dateStr;
  }
  return parsed.toLocaleDateString("en-US", {
    weekday: "long",
    month: "short",
    day: "numeric",
    year: "numeric",
    timeZone: "UTC",
  });
}

export function slotStatusBadge(status: string): {
  status: StatusKey;
  label: string;
} {
  switch (status) {
    case "COMPLETED":
      return { status: "complete", label: "Completed" };
    case "SCHEDULED":
      return { status: "approved", label: "Scheduled" };
    case "CANCELLED":
      return { status: "rejected", label: "Cancelled" };
    default:
      return { status: "draft", label: "Draft" };
  }
}

function matchesScope(
  slot: ScheduleSlotView,
  { currentUserId, scope }: ScheduleFilterCriteria,
): boolean {
  if (currentUserId && scope === "mine") {
    const isSupervisor = slot.supervisorUserId === currentUserId;
    const isCommitteeMember =
      slot.committeeMemberUserIds?.includes(currentUserId) ?? false;
    if (!isSupervisor && !isCommitteeMember) {
      return false;
    }
  }
  return true;
}

function matchesDateAndRoom(
  slot: ScheduleSlotView,
  { dateFilter, roomFilter }: ScheduleFilterCriteria,
): boolean {
  if (dateFilter && slot.date.slice(0, 10) !== dateFilter) {
    return false;
  }
  if (
    roomFilter.trim() &&
    !slot.room.toLowerCase().includes(roomFilter.trim().toLowerCase())
  ) {
    return false;
  }
  return true;
}

export function filterScheduleSlots(
  slots: ScheduleSlotView[],
  criteria: ScheduleFilterCriteria,
): ScheduleSlotView[] {
  return slots.filter(
    (slot) =>
      matchesScope(slot, criteria) && matchesDateAndRoom(slot, criteria),
  );
}

export function planSlotMove(
  slots: ScheduleSlotView[],
  daySlots: ScheduleSlotView[],
  dayIndex: number,
  direction: "up" | "down",
): { sourceSlot: ScheduleSlotView; reordered: ScheduleSlotView[] } | null {
  const targetDayIndex = direction === "up" ? dayIndex - 1 : dayIndex + 1;
  if (targetDayIndex < 0 || targetDayIndex >= daySlots.length) {
    return null;
  }

  const sourceSlot = daySlots[dayIndex];
  const targetSlot = daySlots[targetDayIndex];
  if (!sourceSlot || !targetSlot) {
    return null;
  }

  const sourceIndex = slots.findIndex((s) => s.id === sourceSlot.id);
  const targetIndex = slots.findIndex((s) => s.id === targetSlot.id);
  if (sourceIndex < 0 || targetIndex < 0) {
    return null;
  }

  const reordered = [...slots];
  reordered[sourceIndex] = targetSlot;
  reordered[targetIndex] = sourceSlot;
  return { sourceSlot, reordered };
}
