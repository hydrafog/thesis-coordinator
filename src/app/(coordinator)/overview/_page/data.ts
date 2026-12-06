import { prisma } from "@/core/db/prisma";

export async function loadPendingDrafts(userId: string) {
  const submissions = await prisma.submission.findMany({
    where: {
      thesis: { coordinator: { userId } },
      fileVersions: { some: {} },
    },
    include: {
      thesis: {
        select: {
          id: true,
          title: true,
          student: {
            select: {
              user: { select: { name: true, email: true } },
            },
          },
        },
      },
      fileVersions: {
        orderBy: { version: "desc" },
        take: 1,
        select: { version: true },
      },
      reviews: {
        orderBy: { version: "desc" },
        take: 1,
        select: { version: true },
      },
    },
    orderBy: { updatedAt: "desc" },
    take: 20,
  });

  return submissions
    .filter((submission) => {
      const latestFile = submission.fileVersions[0];
      if (!latestFile) {
        return false;
      }
      const latestReview = submission.reviews[0];
      return !latestReview || latestReview.version < latestFile.version;
    })
    .slice(0, 5);
}
