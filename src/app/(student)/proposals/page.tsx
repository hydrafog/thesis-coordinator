import React from "react";
import { redirect } from "next/navigation";
import { getSessionUser } from "@/core/auth/session";
import { listCoordinatorDirectory } from "@/features/identity/data/profile-repository";
import { findIdentityProfile } from "@/features/identity/data/user-repository";
import { CoordinatorDirectory } from "@/features/identity/presentation/coordinator-directory";
import { listStudentProposals } from "@/features/proposals/data/proposal-repository";

export const dynamic = "force-dynamic";

export default async function ProposalsPage() {
  const user = await getSessionUser();
  if (!user) {
    redirect("/sign-in");
  }

  const [coordinators, proposals, profile] = await Promise.all([
    listCoordinatorDirectory(),
    listStudentProposals(user.id),
    findIdentityProfile(user.id),
  ]);

  return (
    <main id="main">
      <CoordinatorDirectory
        initialCoordinators={coordinators}
        proposals={proposals}
        hasStudentProfile={Boolean(profile?.studentProfile)}
      />
    </main>
  );
}
