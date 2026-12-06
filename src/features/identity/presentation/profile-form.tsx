"use client";

import React, { useMemo } from "react";
import { UserRole } from "@prisma/client";
import { AppearanceSettings } from "@/core/ui/appearance/controls";
import {
  PageTopbarTriggers,
  useInspector,
  type TopbarTriggerItem,
} from "@/core/ui/inspector";
import type { IdentityProfileView } from "../domain/user";
import { CoordinatorProfileForm } from "./profile-form/coordinator-form";
import { ProfileNotices } from "./profile-form/notices";
import {
  AccountSummaryPanel,
  WorkspaceSummaryPanel,
} from "./profile-form/rail";
import { StudentProfileForm } from "./profile-form/student-form";
import { useProfileForm } from "./profile-form/use-profile-form";

export interface ProfileFormProps {
  profile: IdentityProfileView;
  verifiedParam?: string;
}

export function ProfileForm({ profile, verifiedParam }: ProfileFormProps) {
  const { toggleInspector } = useInspector();
  const isStudent = profile.roles.includes(UserRole.STUDENT);
  const isCoordinator = profile.roles.includes(UserRole.COORDINATOR);
  const form = useProfileForm(profile, verifiedParam);
  const acceptedCount = profile.coordinatorProfile?.acceptedCount ?? 0;

  const triggers = useMemo<TopbarTriggerItem[]>(
    () => [
      {
        id: "account-summary",
        label: "Account summary",
        icon: "user-3-line",
        onSelect: () =>
          toggleInspector({
            id: "account-summary",
            title: profile.name ?? profile.email,
            subtitle: "Account & workspace summary",
            body: (
              <div className="stack">
                <AccountSummaryPanel profile={profile} />
                <WorkspaceSummaryPanel appearance={form.appearance} />
              </div>
            ),
          }),
      },
    ],
    [toggleInspector, profile, form.appearance],
  );

  return (
    <main className="stack" id="main">
      <PageTopbarTriggers items={triggers} />

      <ProfileNotices
        profile={profile}
        form={form}
        isStudent={isStudent}
        isCoordinator={isCoordinator}
      />

      {isStudent ? <StudentProfileForm form={form} /> : null}

      {isCoordinator ? (
        <CoordinatorProfileForm form={form} acceptedCount={acceptedCount} />
      ) : null}

      <section className="card">
        <div className="section__head">
          <h2 className="section__label">Display preferences</h2>
          <span className="section__count">Saved on this device</span>
        </div>
        <AppearanceSettings />
      </section>
    </main>
  );
}
