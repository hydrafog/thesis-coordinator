import type { SessionUser } from "@/core/auth/session";
import {
  canActorCloseSession,
  canActorSubmitGrade,
  gradingRepository,
} from "../data/grading-repository";
import { validateGradeValue } from "../domain/grade";
import {
  canCloseGradingSession,
  GradingState,
} from "../domain/grading-session";

export type GradingSessionRecord = NonNullable<
  Awaited<ReturnType<typeof gradingRepository.findSessionById>>
>;

export type CommitteeMembers = NonNullable<
  NonNullable<GradingSessionRecord["defenseSlot"]>["committee"]
>["members"];

export type SessionCheck =
  | {
      ok: true;
      session: GradingSessionRecord;
      committeeMembers: CommitteeMembers;
    }
  | { ok: false; error: string | undefined };

export async function loadGradableSession(
  actor: SessionUser,
  params: { gradingSessionId: string; memberId: string; value: number },
): Promise<SessionCheck> {
  const validation = validateGradeValue(params.value);
  if (!validation.valid) {
    return { ok: false, error: validation.error };
  }

  const session = await gradingRepository.findSessionById(
    params.gradingSessionId,
  );
  if (!session) {
    return { ok: false, error: "Grading session not found." };
  }

  if (session.state === GradingState.CLOSED) {
    return {
      ok: false,
      error: "Grading session is closed. Grades are locked.",
    };
  }

  const committeeMembers = session.defenseSlot?.committee?.members ?? [];
  const authCheck = canActorSubmitGrade(
    actor.id,
    params.memberId,
    committeeMembers,
  );
  if (!authCheck.allowed) {
    return { ok: false, error: authCheck.reason ?? "Forbidden." };
  }
  return { ok: true, session, committeeMembers };
}

function toSessionDomain(session: GradingSessionRecord) {
  return {
    id: session.id,
    defenseSlotId: session.defenseSlotId,
    state: session.state,
    finalAverage: session.finalAverage,
    closedAt: session.closedAt,
    grades: session.grades.map((g) => ({
      id: g.id,
      gradingSessionId: g.gradingSessionId,
      memberId: g.memberId,
      criterion: g.criterion,
      value: g.value,
      weight: g.weight,
      comments: g.comments,
    })),
  };
}

export async function loadClosableSession(
  actor: SessionUser,
  gradingSessionId: string,
): Promise<SessionCheck> {
  const session = await gradingRepository.findSessionById(gradingSessionId);
  if (!session) {
    return { ok: false, error: "Grading session not found." };
  }

  if (session.state === GradingState.CLOSED) {
    return { ok: false, error: "Grading session is already closed." };
  }

  const committeeMembers = session.defenseSlot?.committee?.members ?? [];
  const authCheck = canActorCloseSession(actor, committeeMembers);
  if (!authCheck.allowed) {
    return { ok: false, error: authCheck.reason ?? "Forbidden." };
  }

  const expectedMemberIds = committeeMembers.map((m) => m.userId);

  const closeCheck = canCloseGradingSession(
    toSessionDomain(session),
    expectedMemberIds,
  );

  if (!closeCheck.canClose) {
    return { ok: false, error: closeCheck.reason };
  }
  return { ok: true, session, committeeMembers };
}
