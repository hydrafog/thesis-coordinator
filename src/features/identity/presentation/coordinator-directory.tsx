"use client";

import type { ProposalView } from "@/features/proposals/domain/proposal";
import type { CoordinatorDirectoryItem } from "../domain/user";
import {
  DirectoryToolbar,
  ProfileBanner,
} from "./coordinator-directory/header";
import {
  ProposalsSection,
  ProposeTopicDialog,
  ReviseProposalDialog,
} from "./coordinator-directory/proposals";
import { AdvisorResults } from "./coordinator-directory/results";
import { CapacitySubscriptions } from "./coordinator-directory/subscription";
import { useCoordinatorDirectory } from "./coordinator-directory/use-coordinator-directory";

export interface CoordinatorDirectoryProps {
  initialCoordinators: CoordinatorDirectoryItem[];
  proposals: ProposalView[];
  hasStudentProfile: boolean;
}

export function CoordinatorDirectory({
  initialCoordinators,
  proposals,
  hasStudentProfile,
}: CoordinatorDirectoryProps) {
  const directory = useCoordinatorDirectory({ initialCoordinators, proposals });

  return (
    <div className="stack">
      <CapacitySubscriptions
        coordinators={initialCoordinators}
        onCapacityChanged={directory.handleCapacityChanged}
      />

      {!hasStudentProfile ? <ProfileBanner /> : null}

      <DirectoryToolbar directory={directory} />

      <AdvisorResults
        directory={directory}
        hasStudentProfile={hasStudentProfile}
      />

      {proposals.length > 0 ? (
        <ProposalsSection proposals={proposals} directory={directory} />
      ) : null}

      <ProposeTopicDialog directory={directory} />

      <ReviseProposalDialog directory={directory} />
    </div>
  );
}
