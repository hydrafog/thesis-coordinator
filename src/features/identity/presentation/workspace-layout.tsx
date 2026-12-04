import React from "react";
import { redirect } from "next/navigation";
import { DossierState, ProposalState, UserRole } from "@prisma/client";
import { getSessionUser } from "@/core/auth/session";
import { getAuthConfig } from "@/core/config/app-config";
import { prisma } from "@/core/db/prisma";
import { AppShell } from "@/core/ui/app-shell";
import { signOutAction } from "../actions";
import { findIdentityProfile } from "../data/user-repository";
import { formatPrimaryRole, navigationForRoles } from "../domain/role";

async function loadNavBadges(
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
      canMessage
        ? prisma.message.count({
            where: {
              senderId: { not: userId },
              readAt: null,
              conversation: {
                participants: {
                  some: { userId },
                },
              },
            },
          })
        : Promise.resolve(0),
      isCoordinator
        ? prisma.proposal.count({
            where: {
              state: ProposalState.SUBMITTED,
              thesis: {
                coordinator: { userId },
              },
            },
          })
        : Promise.resolve(0),
      isStaff
        ? prisma.defenseFile.count({
            where: { state: DossierState.SUBMITTED },
          })
        : Promise.resolve(0),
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

export async function WorkspaceLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const sessionUser = await getSessionUser();
  if (!sessionUser) {
    redirect("/sign-in");
  }

  const profile = await findIdentityProfile(sessionUser.id);
  const userName = profile?.name ?? "User";
  const userEmail = profile?.email ?? "";
  const roles = profile?.roles ?? sessionUser.roles;
  const { demoAuthEnabled } = getAuthConfig();

  let badges: Record<string, number> = {};
  try {
    badges = await loadNavBadges(sessionUser.id, roles);
  } catch {
    badges = {};
  }

  const navigation = navigationForRoles(roles).map((group) => ({
    ...group,
    items: group.items.map((item) => ({
      ...item,
      badge: badges[item.href],
    })),
  }));

  return (
    <AppShell
      userName={userName}
      userEmail={userEmail}
      roleLabel={formatPrimaryRole(roles)}
      demoAuthEnabled={demoAuthEnabled}
      navigation={navigation}
      onSignOut={signOutAction}
    >
      {children}
    </AppShell>
  );
}
