import React from "react";
import { redirect } from "next/navigation";
import { getSessionUser } from "@/core/auth/session";
import { getMaxUploadBytes } from "@/core/config/app-config";
import { findIdentityProfile } from "@/features/identity/data/user-repository";
import { listStudentProposals } from "@/features/proposals/data/proposal-repository";
import { loadStudentWorkspace } from "@/features/submissions/service/submission-service";
import { findAssignmentForThesis } from "@/features/supervision/data/assignment-repository";
import { listMilestonesForThesis } from "@/features/supervision/data/milestone-repository";
import { findThesisDetail } from "./_page/data";
import { NoWorkspaceView, SupervisionThesisView } from "./_page/sections";

export const dynamic = "force-dynamic";

export default async function SupervisionPage() {
  const user = await getSessionUser();
  if (!user) {
    redirect("/sign-in");
  }

  const [workspace, proposals] = await Promise.all([
    loadStudentWorkspace(user),
    listStudentProposals(user.id),
  ]);

  if (!workspace) {
    return <NoWorkspaceView proposals={proposals} />;
  }

  const maxBytes = getMaxUploadBytes();
  const [milestones, assignment, thesisDetail, profile] = await Promise.all([
    listMilestonesForThesis(workspace.thesisId),
    findAssignmentForThesis(workspace.thesisId, user.id),
    findThesisDetail(workspace.thesisId),
    findIdentityProfile(user.id),
  ]);

  const firstName = (profile?.name ?? "").trim().split(/\s+/)[0] || undefined;

  return (
    <SupervisionThesisView
      studentFirstName={firstName}
      workspace={workspace}
      maxBytes={maxBytes}
      thesisDetail={thesisDetail}
      assignment={assignment}
      milestones={milestones}
    />
  );
}
