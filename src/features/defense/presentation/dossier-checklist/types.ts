import type {
  DossierState,
  DossierItemType,
  ItemStatus,
} from "../../domain/defense-file";

export interface DossierView {
  id: string;
  thesisId: string;
  studentName: string;
  thesisTitle: string;
  state: DossierState;
  feedback: string | null;
  lockedSubmissionId?: string | null;
  items: Array<{
    id: string;
    type: DossierItemType;
    name: string;
    fileKey: string | null;
    downloadUrl?: string | null;
    status: ItemStatus;
  }>;
}

export type DossierItemView = DossierView["items"][number];
