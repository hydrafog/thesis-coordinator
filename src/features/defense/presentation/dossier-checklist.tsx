"use client";

import React, { useState } from "react";
import { Button } from "@/core/ui/button";
import { Dialog } from "@/core/ui/dialog";
import { EmptyState } from "@/core/ui/empty-state";
import { Person } from "@/core/ui/person";
import { StatusBadge, type StatusKey } from "@/core/ui/status-badge";
import {
  verifyDossierAction,
  returnDossierAction,
  updateDossierItemStatusAction,
} from "../actions";
import {
  DossierState,
  DossierItemType,
  ItemStatus,
} from "../domain/defense-file";

export interface DossierView {
  id: string;
  thesisId: string;
  studentName: string;
  thesisTitle: string;
  state: DossierState;
  feedback: string | null;
  items: Array<{
    id: string;
    type: DossierItemType;
    name: string;
    fileKey: string | null;
    status: ItemStatus;
  }>;
}

interface DossierChecklistProps {
  dossiers: DossierView[];
  isAdmin?: boolean;
}

const DOSSIER_BADGES: Record<
  DossierState,
  { status: StatusKey; label: string }
> = {
  [DossierState.VERIFIED]: { status: "approved", label: "Verified" },
  [DossierState.SUBMITTED]: { status: "submitted", label: "Submitted" },
  [DossierState.RETURNED]: { status: "rejected", label: "Returned" },
  [DossierState.DRAFT]: { status: "draft", label: "Draft" },
};

export function DossierChecklist({
  dossiers,
  isAdmin = false,
}: DossierChecklistProps) {
  const [selectedDossierId, setSelectedDossierId] = useState<string | null>(
    null,
  );
  const [feedback, setFeedback] = useState("");
  const [loading, setLoading] = useState(false);
  const [busyItemId, setBusyItemId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [dialogError, setDialogError] = useState<string | null>(null);

  const handleVerify = async (id: string) => {
    setError(null);
    setLoading(true);
    try {
      const res = await verifyDossierAction(id);
      if (!res.success) {
        setError(res.error || "Failed to verify dossier.");
      }
    } catch {
      setError("Unable to verify dossier. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  const handleOpenReturn = (id: string) => {
    setSelectedDossierId(id);
    setFeedback("");
    setDialogError(null);
  };

  const handleConfirmReturn = async (e: React.FormEvent) => {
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
      }
    } catch {
      setDialogError("Unable to return dossier. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  const handleToggleItem = async (
    defenseFileId: string,
    itemId: string,
    type: DossierItemType,
    currentStatus: ItemStatus,
  ) => {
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
        setError(res.error || "Failed to update dossier item status.");
      }
    } catch {
      setError("Unable to update dossier item status. Please try again.");
    } finally {
      setBusyItemId(null);
    }
  };

  if (dossiers.length === 0) {
    return (
      <EmptyState
        title={isAdmin ? "No dossiers submitted" : "No defense dossier yet"}
        text={
          isAdmin
            ? "Dossiers will appear here when students submit their thesis documents for defense review."
            : "Your defense dossier checklist will appear here once your thesis documents are submitted for verification."
        }
      />
    );
  }

  return (
    <div className="stack">
      {error && (
        <div role="alert" className="feedback feedback--error">
          {error}
        </div>
      )}

      {dossiers.map((dossier) => {
        const badge = DOSSIER_BADGES[dossier.state];
        const completeCount = dossier.items.filter(
          (item) => item.status === ItemStatus.COMPLETE,
        ).length;

        return (
          <article key={dossier.id} className="section">
            <div className="section__head">
              {isAdmin ? (
                <Person name={dossier.studentName} sub={dossier.thesisTitle} />
              ) : (
                <span className="person__name">{dossier.thesisTitle}</span>
              )}
              {isAdmin ? (
                <StatusBadge status={badge.status} label={badge.label} />
              ) : (
                <span className="section__count">
                  {completeCount} of {dossier.items.length} complete
                </span>
              )}
            </div>

            {dossier.feedback && (
              <div className="feedback feedback--warning">
                <strong>Return feedback:</strong> {dossier.feedback}
              </div>
            )}

            <div className="file-list">
              {dossier.items.map((item) => {
                const isComplete = item.status === ItemStatus.COMPLETE;
                const isUpdating = busyItemId === item.id;
                return (
                  <div key={item.id} className="record file-list__row">
                    <span>{item.name}</span>
                    <div className="cluster">
                      <StatusBadge
                        status={isComplete ? "complete" : "pending"}
                        label={isComplete ? "Complete" : "Pending"}
                      />
                      {isAdmin && dossier.state !== DossierState.VERIFIED && (
                        <Button
                          size="sm"
                          disabled={isUpdating || loading}
                          onClick={() =>
                            handleToggleItem(
                              dossier.id,
                              item.id,
                              item.type,
                              item.status,
                            )
                          }
                        >
                          {isUpdating
                            ? "Updating..."
                            : isComplete
                              ? "Mark pending"
                              : "Mark complete"}
                        </Button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>

            {isAdmin && dossier.state === DossierState.SUBMITTED && (
              <div className="cluster">
                <Button
                  variant="primary"
                  size="sm"
                  disabled={loading || busyItemId !== null}
                  onClick={() => handleVerify(dossier.id)}
                >
                  {loading ? "Verifying..." : "Verify dossier"}
                </Button>
                <Button
                  size="sm"
                  data-decision="rejected"
                  disabled={loading || busyItemId !== null}
                  onClick={() => handleOpenReturn(dossier.id)}
                >
                  Return for correction
                </Button>
              </div>
            )}
          </article>
        );
      })}

      <Dialog
        id="return-dossier-dialog"
        title="Return dossier for correction"
        open={selectedDossierId !== null}
        onClose={() => setSelectedDossierId(null)}
      >
        <form onSubmit={handleConfirmReturn} className="form-grid">
          {dialogError && (
            <div role="alert" className="feedback feedback--error">
              {dialogError}
            </div>
          )}

          <div className="field">
            <label htmlFor="return-feedback" className="field__label">
              Correction details and reason
            </label>
            <textarea
              id="return-feedback"
              required
              className="textarea"
              rows={4}
              placeholder="Explain what is missing or needs correction..."
              value={feedback}
              onChange={(e) => setFeedback(e.target.value)}
            />
          </div>

          <div className="dialog__actions">
            <Button type="button" onClick={() => setSelectedDossierId(null)}>
              Cancel
            </Button>
            <Button
              type="submit"
              variant="primary"
              disabled={!feedback.trim() || loading}
            >
              {loading ? "Returning..." : "Confirm return"}
            </Button>
          </div>
        </form>
      </Dialog>
    </div>
  );
}
