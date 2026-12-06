"use client";

import { Button } from "@/core/ui/button";
import { Dialog } from "@/core/ui/dialog";
import { MIN_UNLOCK_REASON_LENGTH } from "./constants";
import type { DossierChecklistState } from "./use-dossier-checklist";

function ReturnFeedbackField({
  feedback,
  setFeedback,
}: Pick<DossierChecklistState, "feedback" | "setFeedback">) {
  return (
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
  );
}

export function ReturnDossierDialog({
  checklist,
}: {
  checklist: DossierChecklistState;
}) {
  const {
    selectedDossierId,
    setSelectedDossierId,
    feedback,
    setFeedback,
    dialogError,
    loading,
    handleConfirmReturn,
  } = checklist;
  return (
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

        <ReturnFeedbackField feedback={feedback} setFeedback={setFeedback} />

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
  );
}

function UnlockReasonField({
  unlockReason,
  setUnlockReason,
}: Pick<DossierChecklistState, "unlockReason" | "setUnlockReason">) {
  return (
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
        {unlockReason.trim().length} / {MIN_UNLOCK_REASON_LENGTH} characters
        minimum
      </span>
    </div>
  );
}

function UnlockActions({
  unlockReason,
  loading,
  onCancel,
}: {
  unlockReason: string;
  loading: boolean;
  onCancel: () => void;
}) {
  return (
    <div className="dialog__actions">
      <Button type="button" onClick={onCancel}>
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
  );
}

export function UnlockSubmissionDialog({
  checklist,
}: {
  checklist: DossierChecklistState;
}) {
  const {
    unlockSubmissionId,
    setUnlockSubmissionId,
    unlockReason,
    setUnlockReason,
    unlockError,
    loading,
    handleConfirmUnlock,
  } = checklist;
  return (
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

        <UnlockReasonField
          unlockReason={unlockReason}
          setUnlockReason={setUnlockReason}
        />

        <UnlockActions
          unlockReason={unlockReason}
          loading={loading}
          onCancel={() => setUnlockSubmissionId(null)}
        />
      </form>
    </Dialog>
  );
}
