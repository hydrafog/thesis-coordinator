import type { committeeRepository } from "@/features/defense/data/committee-repository";
import type { dossierRepository } from "@/features/defense/data/dossier-repository";
import type { slotRepository } from "@/features/defense/data/slot-repository";
import type { ScheduleSlotView } from "@/features/defense/presentation/schedule-board";

type SlotRow = Awaited<ReturnType<typeof slotRepository.findAll>>[number];
type CommitteeRow = Awaited<
  ReturnType<typeof committeeRepository.findAll>
>[number];
type DossierRow = Awaited<ReturnType<typeof dossierRepository.findAll>>[number];

export function toSlotViews(slots: SlotRow[]): ScheduleSlotView[] {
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

export function toVerifiedTheses(verifiedDossiers: DossierRow[]) {
  return verifiedDossiers.map((d) => ({
    id: d.thesisId,
    title: d.thesis.title,
    studentName: d.thesis.student.user.name ?? "Student",
  }));
}

export function toCommitteeSummaries(
  committees: CommitteeRow[],
  slots: SlotRow[],
) {
  return committees.map((committee) => {
    const committeeSlots = slots.filter((s) => s.committeeId === committee.id);
    return {
      id: committee.id,
      name: committee.name,
      room: committeeSlots[0]?.room ?? null,
      count: committeeSlots.length,
    };
  });
}
