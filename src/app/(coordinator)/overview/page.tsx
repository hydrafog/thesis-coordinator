import React from "react";
import { redirect } from "next/navigation";
import { UserRole } from "@prisma/client";
import { defaultHomePathForRoles } from "@/core/auth/domain";
import { getSessionUser } from "@/core/auth/session";
import { findIdentityProfile } from "@/features/identity/data/user-repository";
import { listCoordinatorProposals } from "@/features/proposals/data/proposal-repository";
import { listMilestonesForCoordinator } from "@/features/supervision/data/milestone-repository";
import { OverviewClientRequests } from "./_page/client-shell";
import { CapacityMetrics, DeadlinesSection } from "./_page/sections";

export const dynamic = "force-dynamic";

export default async function OverviewPage() {
  const user = await getSessionUser();
  if (!user) {
    redirect("/sign-in");
  }

  if (!user.roles.includes(UserRole.COORDINATOR)) {
    const target = defaultHomePathForRoles(user.roles);
    if (target !== "/overview") {
      redirect(target);
    }
  }

  const [profile, proposals, milestones] = await Promise.all([
    findIdentityProfile(user.id),
    listCoordinatorProposals(user.id),
    listMilestonesForCoordinator(user.id),
  ]);

  const quota = profile?.coordinatorProfile?.quota ?? 6;
  const used = profile?.coordinatorProfile?.acceptedCount ?? 0;
  const pending = proposals.filter(
    (p) => p.state === "SUBMITTED" || p.state === "CHANGES_REQUESTED",
  );
  const allOpenMilestones = milestones.filter((m) => m.state === "PENDING");
  const visibleDue = allOpenMilestones.slice(0, 5);

  return (
    <main className="stack" id="main">
      <CapacityMetrics
        used={used}
        quota={quota}
        pendingCount={pending.length}
        openDeadlineCount={allOpenMilestones.length}
      />

      <OverviewClientRequests
        proposals={proposals}
        pending={pending}
        milestones={milestones}
      />

      <DeadlinesSection
        openCount={allOpenMilestones.length}
        visibleDue={visibleDue}
      />
    </main>
  );
}
