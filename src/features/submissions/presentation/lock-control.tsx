"use client";

import { Button } from "@/core/ui/button";
import { Dialog, DialogActions } from "@/core/ui/dialog";
import { useLockControl } from "./lock-control/use-lock-control";

export interface LockControlProps {
  submissionId: string;
}

interface LockConfirmBodyProps {
  busy: boolean;
  error: string | null;
  onCancel: () => void;
  onConfirm: () => void;
}

function LockConfirmBody({
  busy,
  error,
  onCancel,
  onConfirm,
}: LockConfirmBodyProps) {
  return (
    <div className="form-grid">
      <p className="muted">
        Locking this version marks it as the final thesis submission for
        defense, completes the final thesis dossier item, and prevents the
        student from uploading or replacing drafts.
      </p>

      {error && (
        <p className="feedback feedback--error" role="alert">
          {error}
        </p>
      )}

      <DialogActions>
        <Button variant="ghost" disabled={busy} onClick={onCancel}>
          Cancel
        </Button>
        <Button variant="primary" disabled={busy} onClick={onConfirm}>
          {busy ? "Locking..." : "Confirm lock"}
        </Button>
      </DialogActions>
    </div>
  );
}

export function LockControl({ submissionId }: LockControlProps) {
  const {
    confirmOpen,
    setConfirmOpen,
    error,
    setError,
    busy,
    handleConfirmLock,
  } = useLockControl(submissionId);

  return (
    <div>
      <Button
        size="sm"
        disabled={busy}
        onClick={() => {
          setError(null);
          setConfirmOpen(true);
        }}
      >
        Lock as final
      </Button>

      <Dialog
        open={confirmOpen}
        onClose={() => {
          if (!busy) {
            setConfirmOpen(false);
          }
        }}
        title="Lock final submission?"
      >
        <LockConfirmBody
          busy={busy}
          error={error}
          onCancel={() => setConfirmOpen(false)}
          onConfirm={handleConfirmLock}
        />
      </Dialog>
    </div>
  );
}
