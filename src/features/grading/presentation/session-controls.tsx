"use client";

import { Dialog } from "@/core/ui/dialog";
import {
  CloseConfirmation,
  SessionAction,
  SessionStatusMessage,
} from "./session-controls/parts";
import { useSessionControls } from "./session-controls/use-session-controls";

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
  const {
    confirmOpen,
    setConfirmOpen,
    loading,
    error,
    handleConfirmClose,
    openConfirm,
  } = useSessionControls(gradingSessionId, onSessionClosed);

  return (
    <div className="stack">
      <div className="split">
        <SessionStatusMessage isClosed={isClosed} isPresident={isPresident} />
        <SessionAction
          isClosed={isClosed}
          isPresident={isPresident}
          canClose={canClose}
          loading={loading}
          minutesDownloadUrl={minutesDownloadUrl}
          onRequestClose={openConfirm}
        />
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
        <CloseConfirmation
          error={error}
          loading={loading}
          onCancel={() => setConfirmOpen(false)}
          onConfirm={() => void handleConfirmClose()}
        />
      </Dialog>
    </div>
  );
}
