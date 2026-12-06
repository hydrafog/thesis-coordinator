"use client";

import { Button } from "@/core/ui/button";
import { DialogActions } from "@/core/ui/dialog";

export function SessionStatusMessage({
  isClosed,
  isPresident,
}: {
  isClosed: boolean;
  isPresident: boolean;
}) {
  return (
    <div className="cluster">
      {isClosed ? (
        <p className="muted">
          Grades locked. Official defense minutes are ready for download.
        </p>
      ) : !isPresident ? (
        <p className="muted">
          Only the committee chair can close grading and generate official
          minutes.
        </p>
      ) : (
        <p className="muted">
          Ensure all committee members have saved their scores before closing.
        </p>
      )}
    </div>
  );
}

interface SessionActionProps {
  isClosed: boolean;
  isPresident: boolean;
  canClose: boolean;
  loading: boolean;
  minutesDownloadUrl: string | null | undefined;
  onRequestClose: () => void;
}

export function SessionAction({
  isClosed,
  isPresident,
  canClose,
  loading,
  minutesDownloadUrl,
  onRequestClose,
}: SessionActionProps) {
  return (
    <div className="cluster">
      {!isClosed ? (
        isPresident && (
          <Button
            variant="danger"
            disabled={!canClose || loading}
            onClick={onRequestClose}
          >
            {loading ? "Closing grading..." : "Close grading"}
          </Button>
        )
      ) : minutesDownloadUrl ? (
        <a
          className="btn btn--primary btn--sm"
          href={minutesDownloadUrl}
          target="_blank"
          rel="noopener noreferrer"
        >
          Download Official Minutes (PDF)
        </a>
      ) : (
        <p className="muted">Minutes PDF unavailable.</p>
      )}
    </div>
  );
}

interface CloseConfirmationProps {
  error: string | null;
  loading: boolean;
  onCancel: () => void;
  onConfirm: () => void;
}

export function CloseConfirmation({
  error,
  loading,
  onCancel,
  onConfirm,
}: CloseConfirmationProps) {
  return (
    <div className="form-grid">
      <p className="muted">
        Closing this session permanently locks all committee scores, marks the
        thesis as defended, and generates the official PDF defense minutes.
      </p>

      {error && (
        <div role="alert" className="feedback feedback--error">
          {error}
        </div>
      )}

      <DialogActions>
        <Button variant="ghost" disabled={loading} onClick={onCancel}>
          Cancel
        </Button>
        <Button variant="primary" disabled={loading} onClick={onConfirm}>
          {loading ? "Closing..." : "Confirm & generate minutes"}
        </Button>
      </DialogActions>
    </div>
  );
}
