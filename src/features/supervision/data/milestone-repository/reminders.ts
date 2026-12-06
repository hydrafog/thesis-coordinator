import { MilestoneState } from "@prisma/client";
import { getAppUrl } from "@/core/config/app-config";
import { prisma } from "@/core/db/prisma";
import { milestoneReminderNotice } from "@/core/mail/templates";
import { sendMail } from "@/core/mail/transport";
import { daysUntilDue } from "../../domain/milestone";

export async function findDueMilestones(
  horizon: Date,
  coordinatorUserId: string | undefined,
) {
  return prisma.milestone.findMany({
    where: {
      state: MilestoneState.PENDING,
      dueAt: { lte: horizon },
      ...(coordinatorUserId
        ? { thesis: { coordinator: { userId: coordinatorUserId } } }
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
}

type DueMilestone = Awaited<ReturnType<typeof findDueMilestones>>[number];

export async function findRecentlyRemindedIds(
  milestoneIds: string[],
  recentCutoff: Date,
): Promise<Set<string>> {
  const recentAudits = await prisma.auditEvent.findMany({
    where: {
      action: "milestone.reminder_sent",
      targetType: "Milestone",
      targetId: { in: milestoneIds },
      createdAt: { gte: recentCutoff },
    },
    select: { targetId: true },
  });
  return new Set(recentAudits.map((a) => a.targetId));
}

export async function deliverReminder(
  milestone: DueMilestone,
  actorId: string | undefined,
  now: Date,
): Promise<boolean> {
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
    await prisma.auditEvent.create({
      data: {
        actorId: actorId ?? student.id,
        action: "milestone.reminder_sent",
        targetType: "Milestone",
        targetId: milestone.id,
        metadata: {
          recipientEmail: student.email,
          dueAt: milestone.dueAt.toISOString(),
        },
      },
    });
  }
  return delivered;
}
