import React from "react";
import { redirect } from "next/navigation";
import { isAdminOrSecretary } from "@/core/auth/roles";
import { getSessionUser } from "@/core/auth/session";
import { listAllAccounts } from "@/features/identity/data/user-repository";
import { AccountsManager } from "@/features/identity/presentation/accounts-manager";

export const dynamic = "force-dynamic";

export default async function AccountsPage() {
  const user = await getSessionUser();
  if (!user || !isAdminOrSecretary(user.roles)) {
    redirect("/sign-in");
  }

  const accounts = await listAllAccounts();

  return (
    <main id="main">
      <AccountsManager accounts={accounts} />
    </main>
  );
}
