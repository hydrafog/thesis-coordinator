"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { useInspector } from "@/core/ui/inspector";
import type { ProposalView } from "@/features/proposals/domain/proposal";
import type { MilestoneView } from "../../../domain/milestone";
import { countByFilter, filterProposals, type RosterFilter } from "./filter";
import { buildProposalInspector } from "./inspector";

interface StudentTableArgs {
  proposals: ProposalView[];
  milestones: MilestoneView[];
  initialProposalId?: string | null;
}

function useTableState(args: StudentTableArgs) {
  const { proposals, milestones } = args;
  const router = useRouter();
  const { openInspector, closeInspector } = useInspector();
  const [filter, setFilter] = useState<RosterFilter>("needs-action");
  const [query, setQuery] = useState("");
  const [addOpen, setAddOpen] = useState(false);
  const [defaultThesisId, setDefaultThesisId] = useState<string | undefined>();

  const counts = useMemo(() => countByFilter(proposals), [proposals]);

  const visible = useMemo(
    () => filterProposals(proposals, filter, query),
    [proposals, filter, query],
  );

  const openProposalDetails = useMemo(
    () => (proposal: ProposalView) =>
      openInspector(
        buildProposalInspector({
          proposal,
          milestones,
          onDecided: () => {
            closeInspector();
            router.refresh();
          },
          onAddDeadline: (thesisId) => {
            setDefaultThesisId(thesisId);
            setAddOpen(true);
          },
        }),
      ),
    [milestones, openInspector, closeInspector, router],
  );

  return {
    router,
    filter,
    setFilter,
    query,
    setQuery,
    addOpen,
    setAddOpen,
    defaultThesisId,
    setDefaultThesisId,
    counts,
    visible,
    openProposalDetails,
  };
}

export function useStudentTable(args: StudentTableArgs) {
  const { proposals, initialProposalId = null } = args;
  const table = useTableState(args);
  const { openProposalDetails } = table;

  useEffect(() => {
    if (!initialProposalId) return;
    const target = proposals.find((p) => p.id === initialProposalId);
    if (target) openProposalDetails(target);
  }, [initialProposalId, proposals, openProposalDetails]);

  return table;
}

export type StudentTableState = ReturnType<typeof useStudentTable>;
