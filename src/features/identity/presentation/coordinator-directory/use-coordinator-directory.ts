"use client";

import { useCallback, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { useToast } from "@/core/ui/toast";
import type { ProposalView } from "@/features/proposals/domain/proposal";
import type { CoordinatorDirectoryItem } from "../../domain/user";
import {
  applyOverrides,
  filterCoordinators,
  findActiveProposal,
  type CapacityOverride,
} from "./model";

function useDirectoryState() {
  const [overrides, setOverrides] = useState<Record<string, CapacityOverride>>(
    {},
  );
  const [query, setQuery] = useState("");
  const [openOnly, setOpenOnly] = useState(false);
  const [targetCoordinator, setTargetCoordinator] =
    useState<CoordinatorDirectoryItem | null>(null);
  const [revising, setRevising] = useState<ProposalView | null>(null);

  const handleCapacityChanged = useCallback(
    (coordinatorId: string, override: CapacityOverride) => {
      setOverrides((current) => ({ ...current, [coordinatorId]: override }));
    },
    [],
  );

  return {
    overrides,
    query,
    setQuery,
    openOnly,
    setOpenOnly,
    targetCoordinator,
    setTargetCoordinator,
    revising,
    setRevising,
    handleCapacityChanged,
  };
}

export function useCoordinatorDirectory(input: {
  initialCoordinators: CoordinatorDirectoryItem[];
  proposals: ProposalView[];
}) {
  const { initialCoordinators, proposals } = input;
  const router = useRouter();
  const { showToast } = useToast();
  const state = useDirectoryState();
  const { overrides, query, openOnly } = state;

  const coordinators = useMemo(
    () => applyOverrides(initialCoordinators, overrides),
    [initialCoordinators, overrides],
  );

  const activeProposal = useMemo(
    () => findActiveProposal(proposals),
    [proposals],
  );

  const filtered = useMemo(
    () => filterCoordinators(coordinators, query, openOnly),
    [coordinators, query, openOnly],
  );

  const handleProposalSent = () => {
    state.setTargetCoordinator(null);
    showToast({ message: "Topic proposal sent.", tone: "success" });
    router.refresh();
  };

  const handleProposalRevised = () => {
    state.setRevising(null);
    showToast({ message: "Revised proposal resubmitted.", tone: "success" });
    router.refresh();
  };

  return {
    ...state,
    coordinators,
    activeProposal,
    filtered,
    handleProposalSent,
    handleProposalRevised,
  };
}

export type CoordinatorDirectoryState = ReturnType<
  typeof useCoordinatorDirectory
>;
