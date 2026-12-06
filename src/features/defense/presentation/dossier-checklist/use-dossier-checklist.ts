"use client";

import type { FormEvent } from "react";
import { useRouter } from "next/navigation";
import { useToast } from "@/core/ui/toast";
import type { DossierItemType, ItemStatus } from "../../domain/defense-file";
import {
  confirmReturn,
  confirmUnlock,
  submitDossier,
  toggleItem,
  verifyDossier,
} from "./handlers";
import { useChecklistState } from "./use-checklist-state";

export function useDossierChecklist(isAdmin: boolean) {
  const router = useRouter();
  const { showToast } = useToast();

  const state = useChecklistState();
  const ctx = { ...state, isAdmin, router, showToast };

  const handleOpenReturn = (id: string) => {
    state.setSelectedDossierId(id);
    state.setFeedback("");
    state.setDialogError(null);
  };

  const handleOpenUnlock = (submissionId: string) => {
    state.setUnlockSubmissionId(submissionId);
    state.setUnlockReason("");
    state.setUnlockError(null);
  };

  return {
    ...state,
    handleSubmitDossier: (thesisId: string, isResubmit: boolean) =>
      submitDossier(ctx, thesisId, isResubmit),
    handleVerify: (id: string) => verifyDossier(ctx, id),
    handleOpenReturn,
    handleConfirmReturn: (e: FormEvent) => confirmReturn(ctx, e),
    handleOpenUnlock,
    handleConfirmUnlock: (e: FormEvent) => confirmUnlock(ctx, e),
    handleToggleItem: (
      defenseFileId: string,
      itemId: string,
      type: DossierItemType,
      currentStatus: ItemStatus,
    ) => toggleItem(ctx, { defenseFileId, itemId, type, currentStatus }),
  };
}

export type DossierChecklistState = ReturnType<typeof useDossierChecklist>;
