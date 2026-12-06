import React from "react";
import { redirect } from "next/navigation";
import { UserRole } from "@prisma/client";
import { getSessionUser } from "@/core/auth/session";
import { getMaxUploadBytes } from "@/core/config/app-config";
import { findIdentityProfile } from "@/features/identity/data/user-repository";
import { listCoordinatorProposals } from "@/features/proposals/data/proposal-repository";
import { loadReviewWorkspace } from "@/features/review/service/review-service";
import { listSupervisedThesesForCoordinator } from "@/features/supervision/data/assignment-repository";
import { listMilestonesForCoordinator } from "@/features/supervision/data/milestone-repository";
import { StudentFeedbackPanel } from "@/features/supervision/presentation/student-feedback-panel";
import { StudentTable } from "@/features/supervision/presentation/student-table";
import { ConfigureProfilePrompt } from "./_page/prompt";

export const dynamic = "force-dynamic";

interface PageProps {
  searchParams?: Promise<{
    tab?: string;
    thesisId?: string;
    proposalId?: string;
  }>;
}

export default async function StudentsPage({ searchParams }: PageProps) {
  const user = await getSessionUser();
  if (
    !user ||
    (!user.roles.includes(UserRole.COORDINATOR) &&
      !user.roles.includes(UserRole.ADMINISTRATOR))
  ) {
    redirect("/sign-in");
  }

  const params = searchParams ? await searchParams : {};
  const activeTab = params.tab === "feedback" ? "feedback" : "roster";

  const [profile, proposals, milestones, supervisedTheses, reviewWorkspace] =
    await Promise.all([
      findIdentityProfile(user.id),
      listCoordinatorProposals(user.id),
      listMilestonesForCoordinator(user.id),
      listSupervisedThesesForCoordinator(user.id),
      loadReviewWorkspace(user, params.thesisId ?? null),
    ]);

  if (!profile?.coordinatorProfile) {
    return <ConfigureProfilePrompt />;
  }

  return (
    <main id="main">
      <StudentTable
        proposals={proposals}
        milestones={milestones}
        supervisedTheses={supervisedTheses}
        quota={profile.coordinatorProfile.quota}
        acceptedCount={profile.coordinatorProfile.acceptedCount}
        initialTab={activeTab}
        initialProposalId={params.proposalId ?? null}
        feedbackContent={
          <StudentFeedbackPanel
            reviewWorkspace={reviewWorkspace}
            maxUploadBytes={getMaxUploadBytes()}
          />
        }
      />
    </main>
  );
}
