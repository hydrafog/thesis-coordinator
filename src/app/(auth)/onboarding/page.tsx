import React from "react";
import { redirect } from "next/navigation";
import { getSessionUser } from "@/core/auth/session";
import { EmptyState } from "@/core/ui/empty-state";
import { findIdentityProfile } from "@/features/identity/data/user-repository";
import { ProfileForm } from "@/features/identity/presentation/profile-form";
import { WorkspaceLayout } from "@/features/identity/presentation/workspace-layout";

export const dynamic = "force-dynamic";

interface PageProps {
  searchParams?: Promise<{ verified?: string }>;
}

export default async function OnboardingPage({ searchParams }: PageProps) {
  const user = await getSessionUser();
  if (!user) {
    redirect("/sign-in");
  }
  const [profile, params] = await Promise.all([
    findIdentityProfile(user.id),
    searchParams ? searchParams : Promise.resolve<{ verified?: string }>({}),
  ]);

  return (
    <WorkspaceLayout>
      {!profile ? (
        <EmptyState
          title="Profile unavailable"
          text="Your account record could not be loaded."
        />
      ) : (
        <ProfileForm profile={profile} verifiedParam={params.verified} />
      )}
    </WorkspaceLayout>
  );
}
