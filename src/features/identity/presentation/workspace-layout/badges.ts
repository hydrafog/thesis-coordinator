import { DossierState, ProposalState, UserRole } from "@prisma/client";
import { prisma } from "@/core/db/prisma";

function countUnreadMessages(userId: string) {
  return prisma.message.count({
    where: {
      senderId: { not: userId },
      readAt: null,
      conversation: {
        participants: {
          some: { userId },
        },
      },
    },
  });
}

function countPendingProposals(userId: string) {
  return prisma.proposal.count({
    where: {
      state: ProposalState.SUBMITTED,
      thesis: {
        coordinator: { userId },
      },
    },
  });
}

function countPendingDossiers() {
  return prisma.defenseFile.count({
    where: { state: DossierState.SUBMITTED },
  });
}

export async function loadNavBadges(
  userId: string,
  roles: UserRole[],
): Promise<Record<string, number>> {
  const isCoordinator = roles.includes(UserRole.COORDINATOR);
  const isStaff =
    roles.includes(UserRole.ADMINISTRATOR) ||
    roles.includes(UserRole.SECRETARY);
  const canMessage = isCoordinator || roles.includes(UserRole.STUDENT);

  const [unreadMessages, pendingProposals, pendingDossiers] = await Promise.all(
    [
      canMessage ? countUnreadMessages(userId) : Promise.resolve(0),
      isCoordinator ? countPendingProposals(userId) : Promise.resolve(0),
      isStaff ? countPendingDossiers() : Promise.resolve(0),
    ],
  );

  const badges: Record<string, number> = {};
  if (unreadMessages > 0) {
    badges["/messages"] = unreadMessages;
    badges["/coordinator/messages"] = unreadMessages;
  }
  if (pendingProposals > 0) {
    badges["/students"] = pendingProposals;
  }
  if (pendingDossiers > 0) {
    badges["/dossiers"] = pendingDossiers;
  }
  return badges;
}
