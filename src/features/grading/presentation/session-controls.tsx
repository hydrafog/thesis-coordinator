"use client";

import React, { useState } from "react";
import { Button } from "@/core/ui/button";
import { closeGradingSessionAction } from "../actions";

interface SessionControlsProps {
  gradingSessionId: string;
  isClosed: boolean;
  canClose: boolean;
  minutesKey?: string | null;
  onSessionClosed?: () => void;
}

export function SessionControls({
  gradingSessionId,
  isClosed,
  canClose,
  minutesKey,
  onSessionClosed,
}: SessionControlsProps) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleClose = async () => {
    if (
      !confirm(
        "Are you sure you want to close grading? This will permanently lock all scores and generate the official minutes.",
      )
    ) {
      return;
    }

    setError(null);
    setLoading(true);

    try {
      const res = await closeGradingSessionAction(gradingSessionId);
      if (!res.success) {
        setError(res.error || "Failed to close session.");
      } else if (onSessionClosed) {
        onSessionClosed();
      }
    } catch {
      setError("Unable to close grading session. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  const handleExport = () => {
    window.print();
  };

  return (
    <div className="stack">
      {error && (
        <div role="alert" className="feedback feedback--error">
          {error}
        </div>
      )}

      <div className="split">
        <div className="cluster">
          {isClosed ? (
            <>
              <p className="muted">Grades locked. Official minutes recorded.</p>
              {minutesKey && (
                <p className="muted">
                  Archive key: <code>{minutesKey}</code>
                </p>
              )}
            </>
          ) : (
            <p className="muted">
              Ensure all committee members have saved their scores before
              closing.
            </p>
          )}
        </div>

        <div className="cluster">
          {!isClosed ? (
            <Button
              variant="primary"
              disabled={!canClose || loading}
              onClick={handleClose}
            >
              {loading ? "Closing grading..." : "Close grading"}
            </Button>
          ) : (
            <Button size="sm" onClick={handleExport}>
              Export minutes
            </Button>
          )}
        </div>
      </div>
    </div>
  );
}
