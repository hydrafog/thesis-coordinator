import { ThesisStatus } from "@prisma/client";
import { prisma } from "@/core/db/prisma";

export async function findSupervisedTheses(actorId: string) {
  return prisma.thesis.findMany({
    where: {
      coordinator: { userId: actorId },
      status: { not: ThesisStatus.PROPOSED },
    },
    orderBy: { createdAt: "asc" },
    select: {
      id: true,
      title: true,
      student: { select: { user: { select: { name: true, email: true } } } },
      supervisorReport: { select: { id: true } },
      submissions: {
        orderBy: { createdAt: "desc" },
        select: {
          state: true,
          fileVersions: {
            orderBy: { version: "desc" },
            take: 1,
            select: { version: true, mimeType: true },
          },
          reviews: {
            orderBy: { createdAt: "desc" },
            select: { version: true, decision: true, createdAt: true },
          },
          similarityReport: {
            select: {
              state: true,
              inputVersion: true,
              resolution: true,
            },
          },
        },
      },
    },
  });
}
