import React from "react";
import { redirect } from "next/navigation";
import { getSessionUser } from "@/core/auth/session";
import { getAuthConfig } from "@/core/config/app-config";
import { AppShell } from "@/core/ui/app-shell";
import { signOutAction } from "../actions";
import { findIdentityProfile } from "../data/user-repository";
import { formatPrimaryRole, navigationForRoles } from "../domain/role";
import { loadNavBadges } from "./workspace-layout/badges";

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
