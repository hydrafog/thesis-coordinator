"use client";

import React, { useMemo } from "react";
import Link from "next/link";
import {
  PageTopbarTriggers,
  type TopbarTriggerItem,
} from "@/core/ui/inspector";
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
  const emptyTriggers = useMemo<TopbarTriggerItem[]>(() => [], []);
  const backAction = useMemo(
    () => (
      <Link className="btn" href="/supervision">
        Back to My Thesis
      </Link>
    ),
    [],
  );

  return (
    <div className="stack">
      <PageTopbarTriggers items={emptyTriggers} primaryAction={backAction} />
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
