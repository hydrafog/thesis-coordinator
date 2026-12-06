import type { FormEvent } from "react";
import type { ToastInput } from "@/core/ui/toast";
import { supersedeSubmissionAction } from "@/features/submissions/actions";
import {
  submitDossierAction,
  verifyDossierAction,
  returnDossierAction,
  updateDossierItemStatusAction,
} from "../../actions/dossier";
import { ItemStatus, type DossierItemType } from "../../domain/defense-file";
import { MIN_UNLOCK_REASON_LENGTH } from "./constants";
import type { ChecklistState } from "./use-checklist-state";

export interface ChecklistContext extends ChecklistState {
  isAdmin: boolean;
  router: { refresh: () => void };
  showToast: (input: ToastInput) => void;
}

export async function submitDossier(
  ctx: ChecklistContext,
  thesisId: string,
  isResubmit: boolean,
) {
  const { setError, setLoading, showToast, router } = ctx;
  setError(null);
  setLoading(true);
  try {
    const res = await submitDossierAction(thesisId);
    if (!res.success) {
      const message = res.error || "Failed to submit dossier.";
      setError(message);
      showToast({ message, tone: "error" });
    } else {
      showToast({
        message: isResubmit
          ? "Dossier resubmitted for staff verification."
          : "Dossier submitted for staff verification.",
        tone: "success",
      });
      router.refresh();
    }
  } catch {
    const message = "Unable to submit dossier. Please try again.";
    setError(message);
    showToast({ message, tone: "error" });
  } finally {
    setLoading(false);
  }
}

export async function verifyDossier(ctx: ChecklistContext, id: string) {
  const { setError, setLoading, showToast, router } = ctx;
  setError(null);
  setLoading(true);
  try {
    const res = await verifyDossierAction(id);
    if (!res.success) {
      const message = res.error || "Failed to verify dossier.";
      setError(message);
      showToast({ message, tone: "error" });
    } else {
      showToast({ message: "Dossier verified.", tone: "success" });
      router.refresh();
    }
  } catch {
    const message = "Unable to verify dossier. Please try again.";
    setError(message);
    showToast({ message, tone: "error" });
  } finally {
    setLoading(false);
  }
}

export async function confirmReturn(ctx: ChecklistContext, e: FormEvent) {
  const {
    selectedDossierId,
    feedback,
    setSelectedDossierId,
    setFeedback,
    setDialogError,
    setLoading,
    showToast,
    router,
  } = ctx;
  e.preventDefault();
  if (!selectedDossierId || !feedback.trim()) {
    return;
  }
  setDialogError(null);
  setLoading(true);
  try {
    const res = await returnDossierAction(selectedDossierId, feedback.trim());
    if (!res.success) {
      setDialogError(res.error || "Failed to return dossier.");
    } else {
      setSelectedDossierId(null);
      setFeedback("");
      showToast({
        message: "Dossier returned to student with feedback.",
        tone: "info",
      });
      router.refresh();
    }
  } catch {
    setDialogError("Unable to return dossier. Please try again.");
  } finally {
    setLoading(false);
  }
}

export async function confirmUnlock(ctx: ChecklistContext, e: FormEvent) {
  const {
    unlockSubmissionId,
    unlockReason,
    setUnlockSubmissionId,
    setUnlockReason,
    setUnlockError,
    setLoading,
    showToast,
    router,
  } = ctx;
  e.preventDefault();
  if (!unlockSubmissionId) {
    return;
  }
  const trimmed = unlockReason.trim();
  if (trimmed.length < MIN_UNLOCK_REASON_LENGTH) {
    setUnlockError(
      `Please enter at least ${MIN_UNLOCK_REASON_LENGTH} characters explaining why this final submission is being unlocked.`,
    );
    return;
  }
  setUnlockError(null);
  setLoading(true);
  try {
    const res = await supersedeSubmissionAction(unlockSubmissionId, trimmed);
    if (!res.success) {
      setUnlockError(res.error || "Failed to unlock final submission.");
    } else {
      setUnlockSubmissionId(null);
      setUnlockReason("");
      showToast({
        message: "Final submission unlocked and superseded.",
        tone: "success",
      });
      router.refresh();
    }
  } catch {
    setUnlockError("Unable to unlock final submission. Please try again.");
  } finally {
    setLoading(false);
  }
}

export async function toggleItem(
  ctx: ChecklistContext,
  target: {
    defenseFileId: string;
    itemId: string;
    type: DossierItemType;
    currentStatus: ItemStatus;
  },
) {
  const { isAdmin, busyItemId, setError, setBusyItemId, showToast, router } =
    ctx;
  const { defenseFileId, itemId, type, currentStatus } = target;
  if (!isAdmin || busyItemId !== null) {
    return;
  }
  const nextStatus =
    currentStatus === ItemStatus.COMPLETE
      ? ItemStatus.PENDING
      : ItemStatus.COMPLETE;

  setError(null);
  setBusyItemId(itemId);
  try {
    const res = await updateDossierItemStatusAction(
      defenseFileId,
      type,
      nextStatus,
    );
    if (!res.success) {
      const message = res.error || "Failed to update dossier item status.";
      setError(message);
      showToast({ message, tone: "error" });
    } else {
      router.refresh();
    }
  } catch {
    const message = "Unable to update dossier item status. Please try again.";
    setError(message);
    showToast({ message, tone: "error" });
  } finally {
    setBusyItemId(null);
  }
}
