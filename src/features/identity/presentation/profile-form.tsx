"use client";

import { UserRole } from "@prisma/client";
import { AppearanceSettings } from "@/core/ui/appearance-controls";
import { Panel } from "@/core/ui/panel";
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
  const isStudent = profile.roles.includes(UserRole.STUDENT);
  const isCoordinator = profile.roles.includes(UserRole.COORDINATOR);
  const form = useProfileForm(profile, verifiedParam);

  const acceptedCount = profile.coordinatorProfile?.acceptedCount ?? 0;

  return (
    <div className="workspace">
      <main className="workspace__main" id="main">
        <ProfileNotices
          profile={profile}
          form={form}
          isStudent={isStudent}
          isCoordinator={isCoordinator}
        />

        {isStudent && <StudentProfileForm form={form} />}

        {isCoordinator && (
          <CoordinatorProfileForm form={form} acceptedCount={acceptedCount} />
        )}

        <Panel
          id="appearance-settings"
          title="Appearance & accessibility"
          defaultCollapsed
        >
          <AppearanceSettings />
        </Panel>
      </main>

      <aside className="workspace__rail">
        <AccountSummaryPanel profile={profile} />

        <WorkspaceSummaryPanel appearance={form.appearance} />
      </aside>
    </div>
  );
}
