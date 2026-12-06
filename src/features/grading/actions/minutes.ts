import { generateDefenseMinutesDocument } from "@/core/pdf/minutes";
import type { CommitteeMembers, GradingSessionRecord } from "./checks";

function buildMinutesScores(
  session: GradingSessionRecord,
  committeeMembers: CommitteeMembers,
) {
  return session.grades.map((g) => {
    const member = committeeMembers.find((m) => m.userId === g.memberId);
    return {
      memberName:
        member?.user?.name ?? member?.user?.email ?? "Committee Member",
      role: member?.role ?? "MEMBER",
      criterion: g.criterion,
      score: g.value,
      weight: g.weight,
    };
  });
}

export function buildSessionMinutes(
  session: GradingSessionRecord,
  committeeMembers: CommitteeMembers,
  average: number,
) {
  const scores = buildMinutesScores(session, committeeMembers);

  const studentUser = session.defenseSlot?.thesis?.student?.user;
  const coordinatorUser = session.defenseSlot?.thesis?.coordinator?.user;

  return generateDefenseMinutesDocument({
    gradingSessionId: session.id,
    studentName: studentUser?.name ?? studentUser?.email ?? "Candidate",
    studyGroup:
      session.defenseSlot?.thesis?.student?.studyGroup ?? "Unassigned",
    thesisTitle: session.defenseSlot?.thesis?.title ?? "Bachelor Thesis",
    coordinatorName: coordinatorUser?.name ?? "Supervisor",
    committeeName:
      session.defenseSlot?.committee?.name ?? "Examination Committee",
    defenseDate: session.defenseSlot?.date ?? new Date(),
    room: session.defenseSlot?.room ?? "Unassigned",
    scores,
    finalAverage: average,
  });
}
