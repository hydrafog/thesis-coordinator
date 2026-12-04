"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Button } from "@/core/ui/button";
import { Dialog } from "@/core/ui/dialog";
import { EmptyState } from "@/core/ui/empty-state";
import { Person } from "@/core/ui/person";
import { StatusBadge, type StatusKey } from "@/core/ui/status-badge";
import { useToast } from "@/core/ui/toast";
import { supersedeSubmissionAction } from "@/features/submissions/actions";
import {
  submitDossierAction,
  verifyDossierAction,
  returnDossierAction,
  updateDossierItemStatusAction,
} from "../actions";
import {
  canVerifyDossier,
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

const ADMIN_TABS: Array<{ state: DossierState; label: string }> = [
  { state: DossierState.SUBMITTED, label: "Awaiting Verification" },
  { state: DossierState.RETURNED, label: "Returned" },
  { state: DossierState.VERIFIED, label: "Verified" },
  { state: DossierState.DRAFT, label: "Draft" },
];

const MIN_UNLOCK_REASON_LENGTH = 10;

function renderStudentPendingHint(type: DossierItemType): React.ReactNode {
  switch (type) {
    case DossierItemType.FINAL_THESIS:
      return (
        <span className="person__sub">
          <Link href="/supervision">Lock your final draft on Supervision</Link>
        </span>
      );
    case DossierItemType.COORDINATOR_REPORT:
      return <span className="person__sub">Waiting for supervisor upload</span>;
    case DossierItemType.SIMILARITY_REPORT:
      return (
        <span className="person__sub">
          Waiting for supervisor similarity review
        </span>
      );
    case DossierItemType.APPROVAL_RECORD:
      return (
        <span className="person__sub">
          Generated automatically on topic approval
        </span>
      );
    default:
      return null;
  }
}

export function DossierChecklist({
  dossiers,
  isAdmin = false,
}: DossierChecklistProps) {
  const router = useRouter();
  const { showToast } = useToast();

  const [activeTab, setActiveTab] = useState<DossierState>(
    DossierState.SUBMITTED,
  );
  const [selectedDossierId, setSelectedDossierId] = useState<string | null>(
    null,
  );
  const [feedback, setFeedback] = useState("");
  const [unlockSubmissionId, setUnlockSubmissionId] = useState<string | null>(
    null,
  );
  const [unlockReason, setUnlockReason] = useState("");
  const [unlockError, setUnlockError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [busyItemId, setBusyItemId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [dialogError, setDialogError] = useState<string | null>(null);

  const handleSubmitDossier = async (thesisId: string, isResubmit: boolean) => {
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
  };

  const handleVerify = async (id: string) => {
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
  };

  const handleOpenUnlock = (submissionId: string) => {
    setUnlockSubmissionId(submissionId);
    setUnlockReason("");
    setUnlockError(null);
  };

  const handleConfirmUnlock = async (e: React.FormEvent) => {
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

  const visibleDossiers = isAdmin
    ? dossiers.filter((d) => d.state === activeTab)
    : dossiers;

  return (
    <div className="stack">
      {isAdmin && (
        <div
          className="tabs"
          role="group"
          aria-label="Filter dossiers by status"
        >
          {ADMIN_TABS.map((tab) => {
            const count = dossiers.filter((d) => d.state === tab.state).length;
            return (
              <button
                key={tab.state}
                type="button"
                className="tab"
                aria-pressed={activeTab === tab.state}
                onClick={() => setActiveTab(tab.state)}
              >
                {tab.label} ({count})
              </button>
            );
          })}
        </div>
      )}

      {error && (
        <div role="alert" className="feedback feedback--error">
          {error}
        </div>
      )}

      {visibleDossiers.length === 0 ? (
        <EmptyState
          title="No dossiers in this status"
          text="Switch tabs to inspect dossiers in other stages of verification."
        />
      ) : (
        visibleDossiers.map((dossier) => {
          const badge = DOSSIER_BADGES[dossier.state];
          const completeCount = dossier.items.filter(
            (item) => item.status === ItemStatus.COMPLETE,
          ).length;
          const readiness = canVerifyDossier(dossier.items);
          const missingCount = readiness.missingItems.length;
          const canStudentSubmit =
            !isAdmin &&
            (dossier.state === DossierState.DRAFT ||
              dossier.state === DossierState.RETURNED);

          return (
            <article key={dossier.id} className="section">
              <div className="section__head">
                {isAdmin ? (
                  <Person
                    name={dossier.studentName}
                    sub={dossier.thesisTitle}
                  />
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

              {isAdmin && dossier.feedback && (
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
                      <div className="record__main">
                        <span>{item.name}</span>
                        {!isAdmin &&
                          !isComplete &&
                          renderStudentPendingHint(item.type)}
                      </div>
                      <div className="cluster">
                        {item.downloadUrl && (
                          <a
                            href={item.downloadUrl}
                            className="btn btn--sm btn--outline"
                            target="_blank"
                            rel="noreferrer"
                          >
                            Download
                          </a>
                        )}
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

              {canStudentSubmit && (
                <div className="stack">
                  <div className="cluster">
                    <Button
                      variant="primary"
                      disabled={!readiness.canVerify || loading}
                      onClick={() =>
                        handleSubmitDossier(
                          dossier.thesisId,
                          dossier.state === DossierState.RETURNED,
                        )
                      }
                    >
                      {loading
                        ? "Submitting..."
                        : dossier.state === DossierState.RETURNED
                          ? "Resubmit After Corrections"
                          : "Submit Dossier for Verification"}
                    </Button>
                    {!readiness.canVerify && (
                      <span className="person__sub">
                        {missingCount} mandatory{" "}
                        {missingCount === 1 ? "item remains" : "items remain"}{" "}
                        before submission.
                      </span>
                    )}
                  </div>
                </div>
              )}

              {isAdmin && (
                <div className="cluster">
                  {dossier.state === DossierState.SUBMITTED && (
                    <>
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
                    </>
                  )}
                  {dossier.lockedSubmissionId && (
                    <Button
                      size="sm"
                      variant="outline"
                      disabled={loading || busyItemId !== null}
                      onClick={() =>
                        handleOpenUnlock(dossier.lockedSubmissionId!)
                      }
                    >
                      Unlock / Supersede Final Submission
                    </Button>
                  )}
                </div>
              )}
            </article>
          );
        })
      )}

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

      <Dialog
        id="unlock-submission-dialog"
        title="Unlock / Supersede Final Submission"
        open={unlockSubmissionId !== null}
        onClose={() => setUnlockSubmissionId(null)}
      >
        <form onSubmit={handleConfirmUnlock} className="form-grid">
          {unlockError && (
            <div role="alert" className="feedback feedback--error">
              {unlockError}
            </div>
          )}

          <p className="person__sub">
            Superseding a locked final submission allows the student to upload a
            corrected thesis version. This action is recorded in the audit log.
          </p>

          <div className="field">
            <label htmlFor="unlock-reason" className="field__label">
              Audit reason (minimum {MIN_UNLOCK_REASON_LENGTH} characters)
            </label>
            <textarea
              id="unlock-reason"
              required
              minLength={MIN_UNLOCK_REASON_LENGTH}
              className="textarea"
              rows={3}
              placeholder="e.g. Student uploaded wrong title page and needs to replace final PDF"
              value={unlockReason}
              onChange={(e) => setUnlockReason(e.target.value)}
            />
            <span className="person__sub">
              {unlockReason.trim().length} / {MIN_UNLOCK_REASON_LENGTH}{" "}
              characters minimum
            </span>
          </div>

          <div className="dialog__actions">
            <Button type="button" onClick={() => setUnlockSubmissionId(null)}>
              Cancel
            </Button>
            <Button
              type="submit"
              variant="danger"
              disabled={
                unlockReason.trim().length < MIN_UNLOCK_REASON_LENGTH || loading
              }
            >
              {loading ? "Unlocking..." : "Confirm unlock"}
            </Button>
          </div>
        </form>
      </Dialog>
    </div>
  );
}
