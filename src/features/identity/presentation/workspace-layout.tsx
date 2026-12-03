import React from "react";
import { redirect } from "next/navigation";
import { getSessionUser } from "@/core/auth/session";
import { getAuthConfig } from "@/core/config/app-config";
import { AppShell } from "@/core/ui/app-shell";
import { signOutAction } from "../actions";
import { findIdentityProfile } from "../data/user-repository";
import { formatPrimaryRole, navigationForRoles } from "../domain/role";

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

  return (
    <AppShell
      userName={userName}
      userEmail={userEmail}
      roleLabel={formatPrimaryRole(roles)}
      demoAuthEnabled={demoAuthEnabled}
      navigation={navigationForRoles(roles)}
      onSignOut={signOutAction}
    >
      {children}
    </AppShell>
  );
}
