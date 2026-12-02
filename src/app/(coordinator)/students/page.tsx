import React from "react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { UserRole } from "@prisma/client";
import { getSessionUser } from "@/core/auth/session";
import { EmptyState } from "@/core/ui/empty-state";
import { findIdentityProfile } from "@/features/identity/data/user-repository";
import { listCoordinatorProposals } from "@/features/proposals/data/proposal-repository";
import { listSupervisedThesesForCoordinator } from "@/features/supervision/data/assignment-repository";
import { listMilestonesForCoordinator } from "@/features/supervision/data/milestone-repository";
import { StudentTable } from "@/features/supervision/presentation/student-table";

export const dynamic = "force-dynamic";

export default async function StudentsPage() {
  const user = await getSessionUser();
  if (
    !user ||
    (!user.roles.includes(UserRole.COORDINATOR) &&
      !user.roles.includes(UserRole.ADMINISTRATOR))
  ) {
    redirect("/sign-in");
  }

  const [profile, proposals, milestones, supervisedTheses] = await Promise.all([
    findIdentityProfile(user.id),
    listCoordinatorProposals(user.id),
    listMilestonesForCoordinator(user.id),
    listSupervisedThesesForCoordinator(user.id),
  ]);

  if (!profile?.coordinatorProfile) {
    return (
      <main id="main">
        <section className="card">
          <EmptyState
            title="Configure your coordinator profile"
            text="Set your research areas and student supervision quota (5–7) to receive proposals."
            action={
              <Link className="btn btn--primary" href="/onboarding">
                Configure profile
              </Link>
            }
          />
        </section>
      </main>
    );
  }

  return (
    <main id="main">
      <StudentTable
        proposals={proposals}
        milestones={milestones}
        supervisedTheses={supervisedTheses}
        quota={profile.coordinatorProfile.quota}
        acceptedCount={profile.coordinatorProfile.acceptedCount}
      />
    </main>
  );
}
