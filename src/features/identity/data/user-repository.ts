import { randomBytes } from "node:crypto";
import { AccountStatus, UserRole } from "@prisma/client";
import { prisma } from "@/core/db/prisma";
import { runInTransaction } from "@/core/db/transaction";
import { DomainError } from "@/core/errors/domain-error";
import type { AccountSummary, IdentityProfileView } from "../domain/user";

const VERIFICATION_TTL_MS = 24 * 60 * 60 * 1000;

export async function findIdentityProfile(
  userId: string,
): Promise<IdentityProfileView | null> {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    include: {
      roles: { select: { role: true } },
      studentProfile: true,
      coordinatorProfile: true,
    },
  });

  if (!user) {
    return null;
  }

  return {
    id: user.id,
    name: user.name ?? user.email,
    email: user.email,
    emailVerified: user.emailVerified ? user.emailVerified.toISOString() : null,
    status: user.status,
    roles: user.roles.map((entry) => entry.role),
    studentProfile: user.studentProfile
      ? {
          id: user.studentProfile.id,
          studyGroup: user.studentProfile.studyGroup,
        }
      : null,
    coordinatorProfile: user.coordinatorProfile
      ? {
          id: user.coordinatorProfile.id,
          researchAreas: user.coordinatorProfile.researchAreas,
          quota: user.coordinatorProfile.quota,
          acceptedCount: user.coordinatorProfile.acceptedCount,
        }
      : null,
  };
}

export async function listAllAccounts(): Promise<AccountSummary[]> {
  const users = await prisma.user.findMany({
    include: {
      roles: { select: { role: true } },
      studentProfile: { select: { studyGroup: true } },
      coordinatorProfile: {
        select: { researchAreas: true, quota: true, acceptedCount: true },
      },
    },
    orderBy: [{ createdAt: "desc" }],
  });

  return users.map((user) => ({
    id: user.id,
    name: user.name ?? user.email,
    email: user.email,
    status: user.status,
    emailVerified: user.emailVerified ? user.emailVerified.toISOString() : null,
    roles: user.roles.map((entry) => entry.role),
    studyGroup: user.studentProfile?.studyGroup ?? null,
    researchAreas: user.coordinatorProfile?.researchAreas ?? null,
    quota: user.coordinatorProfile?.quota ?? null,
    acceptedCount: user.coordinatorProfile?.acceptedCount ?? null,
    createdAt: user.createdAt.toISOString(),
  }));
}

export async function updateAccountStatusAndRoles(input: {
  actorId: string;
  userId: string;
  status: AccountStatus;
  roles: UserRole[];
}): Promise<void> {
  const uniqueRoles = Array.from(new Set(input.roles));

  await runInTransaction(async (tx) => {
    const existing = await tx.user.findUnique({
      where: { id: input.userId },
      select: { id: true, status: true },
    });
    if (!existing) {
      throw new DomainError("not_found", "Account not found.");
    }

    await tx.user.update({
      where: { id: input.userId },
      data: { status: input.status },
    });

    await tx.roleAssignment.deleteMany({
      where: { userId: input.userId },
    });

    await tx.roleAssignment.createMany({
      data: uniqueRoles.map((role) => ({
        userId: input.userId,
        role,
      })),
    });

    await tx.auditEvent.create({
      data: {
        actorId: input.actorId,
        action: "account.updated",
        targetType: "User",
        targetId: input.userId,
        metadata: {
          status: input.status,
          roles: uniqueRoles,
        },
      },
    });
  });
}

export async function issueVerificationToken(email: string): Promise<string> {
  const token = randomBytes(24).toString("hex");
  const expires = new Date(Date.now() + VERIFICATION_TTL_MS);

  await prisma.verificationToken.deleteMany({
    where: { identifier: email },
  });
  await prisma.verificationToken.create({
    data: {
      identifier: email,
      token,
      expires,
    },
  });
  return token;
}
