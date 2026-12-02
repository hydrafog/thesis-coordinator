import { AccountStatus } from "@prisma/client";
import { prisma } from "@/core/db/prisma";
import { runInTransaction } from "@/core/db/transaction";
import {
  assertQuotaCoversAccepted,
  computeRemainingCapacity,
  type CoordinatorProfileInput,
  type StudentProfileInput,
} from "../domain/profile";
import type { CoordinatorDirectoryItem } from "../domain/user";

export async function saveStudentProfile(
  userId: string,
  input: StudentProfileInput,
): Promise<void> {
  await runInTransaction(async (tx) => {
    await tx.user.update({
      where: { id: userId },
      data: { name: input.name },
    });

    await tx.studentProfile.upsert({
      where: { userId },
      update: { studyGroup: input.studyGroup },
      create: { userId, studyGroup: input.studyGroup },
    });
  });
}

export async function saveCoordinatorProfile(
  userId: string,
  input: CoordinatorProfileInput,
): Promise<{ coordinatorId: string; quota: number; acceptedCount: number }> {
  return runInTransaction(async (tx) => {
    const existing = await tx.coordinatorProfile.findUnique({
      where: { userId },
      select: { id: true, acceptedCount: true },
    });
    const acceptedCount = existing?.acceptedCount ?? 0;
    assertQuotaCoversAccepted(input.quota, acceptedCount);

    await tx.user.update({
      where: { id: userId },
      data: { name: input.name },
    });

    const profile = await tx.coordinatorProfile.upsert({
      where: { userId },
      update: {
        researchAreas: input.researchAreas,
        quota: input.quota,
      },
      create: {
        userId,
        researchAreas: input.researchAreas,
        quota: input.quota,
      },
      select: { id: true, quota: true, acceptedCount: true },
    });

    return {
      coordinatorId: profile.id,
      quota: profile.quota,
      acceptedCount: profile.acceptedCount,
    };
  });
}

export async function listCoordinatorDirectory(): Promise<
  CoordinatorDirectoryItem[]
> {
  const profiles = await prisma.coordinatorProfile.findMany({
    where: {
      user: { status: AccountStatus.ACTIVE },
    },
    include: {
      user: { select: { id: true, name: true, email: true } },
    },
    orderBy: [{ user: { name: "asc" } }],
  });

  return profiles.map((profile) => ({
    id: profile.id,
    userId: profile.userId,
    name: profile.user.name ?? profile.user.email,
    email: profile.user.email,
    researchAreas: profile.researchAreas,
    quota: profile.quota,
    acceptedCount: profile.acceptedCount,
    remainingCapacity: computeRemainingCapacity(
      profile.quota,
      profile.acceptedCount,
    ),
  }));
}
