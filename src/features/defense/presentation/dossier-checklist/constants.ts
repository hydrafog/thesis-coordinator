import type { StatusKey } from "@/core/ui/status-badge";
import { DossierState } from "../../domain/defense-file";

export const DOSSIER_BADGES: Record<
  DossierState,
  { status: StatusKey; label: string }
> = {
  [DossierState.VERIFIED]: { status: "approved", label: "Verified" },
  [DossierState.SUBMITTED]: { status: "submitted", label: "Submitted" },
  [DossierState.RETURNED]: { status: "rejected", label: "Returned" },
  [DossierState.DRAFT]: { status: "draft", label: "Draft" },
};

export const ADMIN_TABS: Array<{ state: DossierState; label: string }> = [
  { state: DossierState.SUBMITTED, label: "Awaiting Verification" },
  { state: DossierState.RETURNED, label: "Returned" },
  { state: DossierState.VERIFIED, label: "Verified" },
  { state: DossierState.DRAFT, label: "Draft" },
];

export const MIN_UNLOCK_REASON_LENGTH = 10;
