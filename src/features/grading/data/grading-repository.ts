import { prisma } from "@/core/db/prisma";
import { GradingState, UserRole } from "@prisma/client";

export interface CommitteeMemberRef {
  userId: string;
  role: "PRESIDENT" | "MEMBER";
}

export function isCommitteeMember(
  members: ReadonlyArray<CommitteeMemberRef>,
  userId: string,
): boolean {
  return members.some((member) => member.userId === userId);
}

export function canActorSubmitGrade(
  actorId: string,
  targetMemberId: string,
  members: ReadonlyArray<CommitteeMemberRef>,
): { allowed: boolean; reason?: string } {
  if (!isCommitteeMember(members, actorId)) {
    return {
      allowed: false,
      reason: "Only assigned committee members can submit grades.",
    };
  }
  if (actorId !== targetMemberId) {
    return {
      allowed: false,
      reason: "Committee members can only submit their own grade.",
    };
  }
  return { allowed: true };
}

export function canActorCloseSession(
  actor: { id: string; roles: ReadonlyArray<UserRole> },
  members: ReadonlyArray<CommitteeMemberRef>,
): { allowed: boolean; reason?: string } {
  const membership = members.find((member) => member.userId === actor.id);
  if (!membership) {
    return {
      allowed: false,
      reason: "Only a member of this committee can close the grading session.",
    };
  }
  if (
    membership.role === "PRESIDENT" ||
    actor.roles.includes(UserRole.COMMITTEE_PRESIDENT)
  ) {
    return { allowed: true };
  }
  return {
    allowed: false,
    reason: "Only the committee president can close the grading session.",
  };
}

export class GradingRepository {
  async findSessionBySlotId(defenseSlotId: string) {
    return prisma.gradingSession.findUnique({
      where: { defenseSlotId },
      include: {
        grades: true,
        minutes: true,
        defenseSlot: {
          include: {
            committee: {
              include: {
                members: {
                  include: {
                    user: {
                      select: { id: true, name: true, email: true },
                    },
                  },
                },
              },
            },
            thesis: {
              include: {
                student: {
                  include: {
                    user: {
                      select: { id: true, name: true, email: true },
                    },
                  },
                },
                coordinator: {
                  include: {
                    user: {
                      select: { id: true, name: true, email: true },
                    },
                  },
                },
              },
            },
          },
        },
      },
    });
  }

  async findSessionById(id: string) {
    return prisma.gradingSession.findUnique({
      where: { id },
      include: {
        grades: true,
        minutes: true,
        defenseSlot: {
          include: {
            committee: {
              include: {
                members: {
                  include: {
                    user: {
                      select: { id: true, name: true, email: true },
                    },
                  },
                },
              },
            },
            thesis: {
              include: {
                student: {
                  include: {
                    user: {
                      select: { id: true, name: true, email: true },
                    },
                  },
                },
                coordinator: {
                  include: {
                    user: {
                      select: { id: true, name: true, email: true },
                    },
                  },
                },
              },
            },
          },
        },
      },
    });
  }

  async createOrGetSession(defenseSlotId: string) {
    const existing = await this.findSessionBySlotId(defenseSlotId);
    if (existing) {
      return existing;
    }

    return prisma.gradingSession.create({
      data: {
        defenseSlotId,
        state: GradingState.OPEN,
      },
      include: {
        grades: true,
        minutes: true,
        defenseSlot: {
          include: {
            committee: {
              include: {
                members: {
                  include: {
                    user: {
                      select: { id: true, name: true, email: true },
                    },
                  },
                },
              },
            },
            thesis: {
              include: {
                student: {
                  include: {
                    user: {
                      select: { id: true, name: true, email: true },
                    },
                  },
                },
                coordinator: {
                  include: {
                    user: {
                      select: { id: true, name: true, email: true },
                    },
                  },
                },
              },
            },
          },
        },
      },
    });
  }

  async upsertGrade(params: {
    gradingSessionId: string;
    memberId: string;
    value: number;
    criterion?: string;
    weight?: number;
    comments?: string | null;
  }) {
    const criterion = params.criterion ?? "general";
    const weight = params.weight ?? 1.0;

    return prisma.grade.upsert({
      where: {
        gradingSessionId_memberId_criterion: {
          gradingSessionId: params.gradingSessionId,
          memberId: params.memberId,
          criterion,
        },
      },
      update: {
        value: params.value,
        weight,
        comments: params.comments,
      },
      create: {
        gradingSessionId: params.gradingSessionId,
        memberId: params.memberId,
        criterion,
        value: params.value,
        weight,
        comments: params.comments,
      },
    });
  }

  async findSessionSummariesBySlotIds(slotIds: string[]) {
    if (slotIds.length === 0) {
      return [];
    }
    return prisma.gradingSession.findMany({
      where: { defenseSlotId: { in: slotIds } },
      select: {
        defenseSlotId: true,
        state: true,
        _count: { select: { grades: true } },
      },
    });
  }

  async closeSession(id: string, finalAverage: number) {
    return prisma.gradingSession.update({
      where: { id },
      data: {
        state: GradingState.CLOSED,
        finalAverage,
        closedAt: new Date(),
      },
      include: {
        grades: true,
        minutes: true,
      },
    });
  }
}

export const gradingRepository = new GradingRepository();
