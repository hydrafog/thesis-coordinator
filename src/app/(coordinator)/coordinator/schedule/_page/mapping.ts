import type { slotRepository } from "@/features/defense/data/slot-repository";
import type { CommitteeSummary } from "@/features/defense/presentation/defense-tabs";
import type { ScheduleSlotView } from "@/features/defense/presentation/schedule-board";

type SlotRecord = Awaited<ReturnType<typeof slotRepository.findAll>>[number];

export function toSlotViews(slots: SlotRecord[]): ScheduleSlotView[] {
  return slots.map((s) => ({
    id: s.id,
    date: s.date.toISOString(),
    startTime: s.startTime,
    endTime: s.endTime,
    durationMinutes: s.durationMinutes,
    room: s.room,
    status: s.status,
    order: s.order,
    studentName: s.thesis?.student.user.name ?? "Unassigned",
    thesisTitle: s.thesis?.title,
    committeeName: s.committee?.name,
    supervisorUserId: s.thesis?.coordinator?.user?.id ?? null,
    committeeMemberUserIds: s.committee
      ? s.committee.members.map((m) => m.userId)
      : [],
  }));
}

export function summarizeCommittees(slots: SlotRecord[]): CommitteeSummary[] {
  return Array.from(
    slots
      .reduce((acc, slot) => {
        const name = slot.committee?.name;
        if (!name) {
          return acc;
        }
        const existing = acc.get(name);
        if (existing) {
          existing.count += 1;
        } else {
          acc.set(name, { name, room: slot.room, count: 1 });
        }
        return acc;
      }, new Map<string, CommitteeSummary>())
      .values(),
  );
}
