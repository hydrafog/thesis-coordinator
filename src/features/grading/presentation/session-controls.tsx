"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/core/ui/button";
import { Dialog, DialogActions } from "@/core/ui/dialog";
import { useToast } from "@/core/ui/toast";
import { closeGradingSessionAction } from "../actions";

interface SessionControlsProps {
  gradingSessionId: string;
  isClosed: boolean;
  canClose: boolean;
  isPresident?: boolean;
  minutesDownloadUrl?: string | null;
  onSessionClosed?: () => void;
}

export function SessionControls({
  gradingSessionId,
  isClosed,
  canClose,
  isPresident = true,
  minutesDownloadUrl,
  onSessionClosed,
}: SessionControlsProps) {
  const router = useRouter();
  const { showToast } = useToast();
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleConfirmClose = async () => {
    setError(null);
    setLoading(true);

    try {
      const res = await closeGradingSessionAction(gradingSessionId);
      if (!res.success) {
        setError(res.error || "Failed to close session.");
      } else {
        setConfirmOpen(false);
        showToast({
          tone: "success",
          message: "Grading finalized and official defense minutes generated.",
        });
        onSessionClosed?.();
        router.refresh();
      }
    } catch {
      setError("Unable to close grading session. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="stack">
      <div className="split">
        <div className="cluster">
          {isClosed ? (
            <p className="muted">
              Grades locked. Official defense minutes are ready for download.
            </p>
          ) : !isPresident ? (
            <p className="muted">
              Only the committee president can close grading and generate
              official minutes.
            </p>
          ) : (
            <p className="muted">
              Ensure all committee members have saved their scores before
              closing.
            </p>
          )}
        </div>

        <div className="cluster">
          {!isClosed ? (
            isPresident && (
              <Button
                variant="primary"
                disabled={!canClose || loading}
                onClick={() => {
                  setError(null);
                  setConfirmOpen(true);
                }}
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
      </div>

      <Dialog
        open={confirmOpen}
        onClose={() => {
          if (!loading) {
            setConfirmOpen(false);
          }
        }}
        title="Close grading session?"
      >
        <div className="form-grid">
          <p className="muted">
            Closing this session permanently locks all committee scores, marks
            the thesis as defended, and generates the official PDF defense
            minutes.
          </p>

          {error && (
            <div role="alert" className="feedback feedback--error">
              {error}
            </div>
          )}

          <DialogActions>
            <Button
              variant="ghost"
              disabled={loading}
              onClick={() => setConfirmOpen(false)}
            >
              Cancel
            </Button>
            <Button
              variant="primary"
              disabled={loading}
              onClick={() => void handleConfirmClose()}
            >
              {loading ? "Closing..." : "Confirm & generate minutes"}
            </Button>
          </DialogActions>
        </div>
      </Dialog>
    </div>
  );
}
