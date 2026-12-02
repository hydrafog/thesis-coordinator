import React from "react";
import { redirect } from "next/navigation";
import { getSessionUser } from "@/core/auth/session";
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
  const roles = profile?.roles ?? sessionUser.roles;

  return (
    <AppShell
      userName={userName}
      roleLabel={formatPrimaryRole(roles)}
      navigation={navigationForRoles(roles)}
      onSignOut={signOutAction}
    >
      {children}
    </AppShell>
  );
}
