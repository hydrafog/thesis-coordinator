import { UserRole } from "@prisma/client";
import type { SessionUser } from "@/core/auth/session";
import { createDownloadUrl } from "@/core/storage/signed-url";
import type { slotRepository } from "@/features/defense/data/slot-repository";
import {
  canActorCloseSession,
  type gradingRepository,
} from "@/features/grading/data/grading-repository";
import { computeLiveMean } from "@/features/grading/domain/grading-session";
import type { CommitteeMemberGradeRow } from "@/features/grading/presentation/grade-entry";

export type SlotRecord = Awaited<
  ReturnType<typeof slotRepository.findAll>
>[number];
export type GradingSession = Awaited<
  ReturnType<typeof gradingRepository.createOrGetSession>
>;

export function selectGradingSlots(
  user: SessionUser,
  allSlots: SlotRecord[],
  scope: string | undefined,
) {
  const isStaff =
    user.roles.includes(UserRole.ADMINISTRATOR) ||
    user.roles.includes(UserRole.SECRETARY);
  const showAll = isStaff && scope === "all";
  const slots = showAll
    ? allSlots
    : allSlots.filter((slot) =>
        slot.committee?.members.some((m) => m.userId === user.id),
      );
  return { isStaff, showAll, slots };
}

function buildMemberRows(
  committeeMembers: NonNullable<SlotRecord["committee"]>["members"],
  grades: GradingSession["grades"],
): CommitteeMemberGradeRow[] {
  return committeeMembers.map((m) => {
    const existing = grades.find((g) => g.memberId === m.userId);
    return {
      memberId: m.userId,
      name: m.user.name ?? m.user.email,
      role: m.role,
      currentGrade: existing ? existing.value : null,
      criterion: existing?.criterion,
      weight: existing?.weight,
    };
  });
}

export function deriveGradingState(
  user: SessionUser,
  activeSlot: SlotRecord,
  session: GradingSession,
) {
  const committeeMembers = activeSlot.committee?.members ?? [];
  const grades = session.grades;
  const memberRows = buildMemberRows(committeeMembers, grades);

  const { average, formatted } = computeLiveMean(
    grades.map((g) => ({ value: g.value, weight: g.weight })),
  );
  const isClosed = session.state === "CLOSED";
  const validCount = memberRows.filter((m) => m.currentGrade !== null).length;
  const isPresident = canActorCloseSession(user, committeeMembers).allowed;
  const canClose =
    !isClosed &&
    isPresident &&
    memberRows.length > 0 &&
    validCount === memberRows.length;
  const minutesUrl = session.minutes?.pdfKey
    ? createDownloadUrl(session.minutes.pdfKey, user.id)
    : null;

  return {
    memberRows,
    average,
    formatted,
    isClosed,
    validCount,
    isPresident,
    canClose,
    minutesUrl,
  };
}

export type GradingState = ReturnType<typeof deriveGradingState>;
