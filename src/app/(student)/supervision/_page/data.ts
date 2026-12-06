import { prisma } from "@/core/db/prisma";

export function findThesisDetail(thesisId: string) {
  return prisma.thesis.findUnique({
    where: { id: thesisId },
    include: {
      coordinator: {
        include: {
          user: { select: { name: true, email: true } },
        },
      },
      proposals: {
        orderBy: { updatedAt: "desc" },
        take: 1,
      },
    },
  });
}
