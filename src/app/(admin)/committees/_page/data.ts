import { prisma } from "@/core/db/prisma";

export async function loadCommitteesPageData() {
  const [committees, users] = await Promise.all([
    prisma.committee.findMany({
      include: {
        members: {
          include: {
            user: {
              select: {
                id: true,
                name: true,
                email: true,
              },
            },
          },
        },
        _count: {
          select: {
            defenseSlots: true,
          },
        },
      },
      orderBy: { name: "asc" },
    }),
    prisma.user.findMany({
      select: { id: true, name: true, email: true },
      orderBy: { name: "asc" },
    }),
  ]);

  return { committees, users };
}

export type CommitteeRow = Awaited<
  ReturnType<typeof loadCommitteesPageData>
>["committees"][number];
