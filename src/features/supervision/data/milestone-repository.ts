import { MilestoneState, ThesisStatus, UserRole } from "@prisma/client";
import { prisma } from "@/core/db/prisma";
import { DomainError } from "@/core/errors/domain-error";
import {
  DEFAULT_REMINDER_WINDOW_DAYS,
  type CreateMilestoneInput,
  type MilestoneView,
} from "../domain/milestone";
import {
  deliverReminder,
  findDueMilestones,
  findRecentlyRemindedIds,
} from "./milestone-repository/reminders";

export async function listMilestonesForThesis(
  thesisId: string,
): Promise<MilestoneView[]> {
  const milestones = await prisma.milestone.findMany({
    where: { thesisId },
    include: {
      thesis: {
        include: {
          student: {
            include: { user: { select: { name: true, email: true } } },
          },
        },
      },
    },
    orderBy: [{ dueAt: "asc" }],
  });

  return milestones.map((milestone) => ({
    id: milestone.id,
    thesisId: milestone.thesisId,
    thesisTitle: milestone.thesis.title,
    studentName:
      milestone.thesis.student.user.name ?? milestone.thesis.student.user.email,
    title: milestone.title,
    description: milestone.description,
    dueAt: milestone.dueAt.toISOString(),
    completedAt: milestone.completedAt
      ? milestone.completedAt.toISOString()
      : null,
    state: milestone.state,
  }));
}

export async function listMilestonesForCoordinator(
  coordinatorUserId: string,
): Promise<MilestoneView[]> {
  const milestones = await prisma.milestone.findMany({
    where: {
      thesis: { coordinator: { userId: coordinatorUserId } },
    },
    include: {
      thesis: {
        include: {
          student: {
            include: { user: { select: { name: true, email: true } } },
          },
        },
      },
    },
    orderBy: [{ dueAt: "asc" }],
  });

  return milestones.map((milestone) => ({
    id: milestone.id,
    thesisId: milestone.thesisId,
    thesisTitle: milestone.thesis.title,
    studentName:
      milestone.thesis.student.user.name ?? milestone.thesis.student.user.email,
    title: milestone.title,
    description: milestone.description,
    dueAt: milestone.dueAt.toISOString(),
    completedAt: milestone.completedAt
      ? milestone.completedAt.toISOString()
      : null,
    state: milestone.state,
  }));
}

export async function createMilestoneRecord(
  actor: { id: string; roles: UserRole[] },
  input: CreateMilestoneInput,
): Promise<string> {
  const thesis = await prisma.thesis.findUnique({
    where: { id: input.thesisId },
    include: { coordinator: { select: { userId: true } } },
  });
  if (!thesis) {
    throw new DomainError("not_found", "Thesis not found.");
  }

  const isStaff =
    actor.roles.includes(UserRole.ADMINISTRATOR) ||
    actor.roles.includes(UserRole.SECRETARY);
  if (!isStaff && thesis.coordinator?.userId !== actor.id) {
    throw new DomainError(
      "forbidden",
      "Only the thesis coordinator can create milestones.",
    );
  }
  if (thesis.status === ThesisStatus.PROPOSED) {
    throw new DomainError(
      "invalid_transition",
      "Milestones can only be added after the topic is approved.",
    );
  }

  const created = await prisma.milestone.create({
    data: {
      thesisId: thesis.id,
      title: input.title,
      description: input.description || null,
      dueAt: new Date(input.dueAt),
    },
    select: { id: true },
  });

  return created.id;
}

export async function toggleMilestoneState(
  actor: { id: string; roles: UserRole[] },
  milestoneId: string,
): Promise<MilestoneState> {
  const milestone = await prisma.milestone.findUnique({
    where: { id: milestoneId },
    include: {
      thesis: {
        include: {
          student: { select: { userId: true } },
          coordinator: { select: { userId: true } },
        },
      },
    },
  });
  if (!milestone) {
    throw new DomainError("not_found", "Milestone not found.");
  }

  const isStaff =
    actor.roles.includes(UserRole.ADMINISTRATOR) ||
    actor.roles.includes(UserRole.SECRETARY);
  const isMember =
    milestone.thesis.student.userId === actor.id ||
    milestone.thesis.coordinator?.userId === actor.id;
  if (!isStaff && !isMember) {
    throw new DomainError(
      "forbidden",
      "You cannot update milestones for this thesis.",
    );
  }

  const nextState =
    milestone.state === MilestoneState.COMPLETED
      ? MilestoneState.PENDING
      : MilestoneState.COMPLETED;

  await prisma.milestone.update({
    where: { id: milestone.id },
    data: {
      state: nextState,
      completedAt: nextState === MilestoneState.COMPLETED ? new Date() : null,
    },
  });

  return nextState;
}

export async function deleteMilestoneRecord(
  actor: { id: string; roles: UserRole[] },
  milestoneId: string,
): Promise<void> {
  const milestone = await prisma.milestone.findUnique({
    where: { id: milestoneId },
    include: {
      thesis: {
        include: { coordinator: { select: { userId: true } } },
      },
    },
  });
  if (!milestone) {
    throw new DomainError("not_found", "Milestone not found.");
  }

  const isStaff =
    actor.roles.includes(UserRole.ADMINISTRATOR) ||
    actor.roles.includes(UserRole.SECRETARY);
  if (!isStaff && milestone.thesis.coordinator?.userId !== actor.id) {
    throw new DomainError(
      "forbidden",
      "Only the thesis coordinator can remove milestones.",
    );
  }

  await prisma.milestone.delete({ where: { id: milestone.id } });
}

export interface ReminderDispatchSummary {
  scanned: number;
  sent: number;
  skipped: number;
}

export async function dispatchDueMilestoneReminders(input: {
  actorId?: string;
  coordinatorUserId?: string;
  windowDays?: number;
}): Promise<ReminderDispatchSummary> {
  const now = new Date();
  const windowDays = input.windowDays ?? DEFAULT_REMINDER_WINDOW_DAYS;
  const horizon = new Date(now.getTime() + windowDays * 24 * 60 * 60 * 1000);
  const recentCutoff = new Date(now.getTime() - 24 * 60 * 60 * 1000);

  const dueMilestones = await findDueMilestones(
    horizon,
    input.coordinatorUserId,
  );

  if (dueMilestones.length === 0) {
    return { scanned: 0, sent: 0, skipped: 0 };
  }

  const alreadyReminded = await findRecentlyRemindedIds(
    dueMilestones.map((m) => m.id),
    recentCutoff,
  );

  let sent = 0;
  let skipped = 0;

  for (const milestone of dueMilestones) {
    if (alreadyReminded.has(milestone.id)) {
      skipped += 1;
      continue;
    }

    if (await deliverReminder(milestone, input.actorId, now)) {
      sent += 1;
    } else {
      skipped += 1;
    }
  }

  return { scanned: dueMilestones.length, sent, skipped };
}
