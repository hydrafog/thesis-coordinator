"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/core/ui/button";
import { Dialog, DialogActions } from "@/core/ui/dialog";
import { useToast } from "@/core/ui/toast";
import { lockSubmissionAction } from "../actions";

export interface LockControlProps {
  submissionId: string;
}

export function LockControl({ submissionId }: LockControlProps) {
  const router = useRouter();
  const { showToast } = useToast();
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function handleConfirmLock() {
    setBusy(true);
    setError(null);
    const result = await lockSubmissionAction(submissionId);
    setBusy(false);
    if (!result.success) {
      setError(result.error);
      return;
    }
    setConfirmOpen(false);
    showToast({
      tone: "success",
      message: "Final submission locked and thesis marked as submitted.",
    });
    router.refresh();
  }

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
            <Button
              variant="ghost"
              disabled={busy}
              onClick={() => setConfirmOpen(false)}
            >
              Cancel
            </Button>
            <Button
              variant="primary"
              disabled={busy}
              onClick={handleConfirmLock}
            >
              {busy ? "Locking..." : "Confirm lock"}
            </Button>
          </DialogActions>
        </div>
      </Dialog>
    </div>
  );
}
