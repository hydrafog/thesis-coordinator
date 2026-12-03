import { MilestoneState, UserRole } from "@prisma/client";
import { getAppUrl } from "@/core/config/app-config";
import { prisma } from "@/core/db/prisma";
import { DomainError } from "@/core/errors/domain-error";
import { milestoneReminderNotice } from "@/core/mail/templates";
import { sendMail } from "@/core/mail/transport";
import {
  DEFAULT_REMINDER_WINDOW_DAYS,
  daysUntilDue,
  type CreateMilestoneInput,
  type MilestoneView,
} from "../domain/milestone";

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

  const dueMilestones = await prisma.milestone.findMany({
    where: {
      state: MilestoneState.PENDING,
      dueAt: { lte: horizon },
      ...(input.coordinatorUserId
        ? { thesis: { coordinator: { userId: input.coordinatorUserId } } }
        : {}),
    },
    include: {
      thesis: {
        include: {
          student: {
            include: {
              user: { select: { id: true, name: true, email: true } },
            },
          },
        },
      },
    },
    orderBy: { dueAt: "asc" },
  });

  if (dueMilestones.length === 0) {
    return { scanned: 0, sent: 0, skipped: 0 };
  }

  const recentAudits = await prisma.auditEvent.findMany({
    where: {
      action: "milestone.reminder_sent",
      targetType: "Milestone",
      targetId: { in: dueMilestones.map((m) => m.id) },
      createdAt: { gte: recentCutoff },
    },
    select: { targetId: true },
  });
  const alreadyReminded = new Set(recentAudits.map((a) => a.targetId));

  let sent = 0;
  let skipped = 0;

  for (const milestone of dueMilestones) {
    if (alreadyReminded.has(milestone.id)) {
      skipped += 1;
      continue;
    }

    const student = milestone.thesis.student.user;
    const mail = milestoneReminderNotice({
      recipientName: student.name ?? student.email,
      thesisTitle: milestone.thesis.title,
      milestoneTitle: milestone.title,
      dueDate: milestone.dueAt.toISOString().slice(0, 10),
      daysRemaining: daysUntilDue(milestone.dueAt, now),
      link: `${getAppUrl()}/supervision`,
    });

    const delivered = await sendMail({
      to: student.email,
      subject: mail.subject,
      text: mail.text,
    });

    if (delivered) {
      sent += 1;
      await prisma.auditEvent.create({
        data: {
          actorId: input.actorId ?? student.id,
          action: "milestone.reminder_sent",
          targetType: "Milestone",
          targetId: milestone.id,
          metadata: {
            recipientEmail: student.email,
            dueAt: milestone.dueAt.toISOString(),
          },
        },
      });
    } else {
      skipped += 1;
    }
  }

  return { scanned: dueMilestones.length, sent, skipped };
}
