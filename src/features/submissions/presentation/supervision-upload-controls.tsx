"use client";

import React, { useState } from "react";
import { Button } from "@/core/ui/button";
import { Dialog } from "@/core/ui/dialog";
import { UploadForm } from "./upload-form";

export interface NewDraftButtonProps {
  thesisId: string;
  milestones: Array<{ id: string; title: string }>;
  maxBytes: number;
}

export function NewDraftButton({
  thesisId,
  milestones,
  maxBytes,
}: NewDraftButtonProps) {
  const [open, setOpen] = useState(false);

  return (
    <>
      <Button variant="primary" size="sm" onClick={() => setOpen(true)}>
        + New Draft
      </Button>

      <Dialog
        open={open}
        onClose={() => setOpen(false)}
        title="Upload new draft"
        id="new-draft-dialog"
      >
        {open && (
          <UploadForm
            thesisId={thesisId}
            milestones={milestones}
            maxBytes={maxBytes}
            onSuccess={() => setOpen(false)}
          />
        )}
      </Dialog>
    </>
  );
}

export interface UploadNewVersionButtonProps {
  thesisId: string;
  submissionId: string;
  submissionTitle: string;
  nextVersion: number;
  maxBytes: number;
}

export function UploadNewVersionButton({
  thesisId,
  submissionId,
  submissionTitle,
  nextVersion,
  maxBytes,
}: UploadNewVersionButtonProps) {
  const [open, setOpen] = useState(false);

  return (
    <div>
      <Button variant="secondary" size="sm" onClick={() => setOpen(true)}>
        Upload New Version (v{nextVersion})
      </Button>

      <Dialog
        open={open}
        onClose={() => setOpen(false)}
        title={`Upload v${nextVersion} — ${submissionTitle}`}
        id={`upload-version-${submissionId}`}
      >
        {open && (
          <UploadForm
            thesisId={thesisId}
            submissionId={submissionId}
            milestones={[]}
            maxBytes={maxBytes}
            onSuccess={() => setOpen(false)}
          />
        )}
      </Dialog>
    </div>
  );
}

export interface EarlierVersionsToggleProps {
  count: number;
  children: React.ReactNode;
}

export function EarlierVersionsToggle({
  count,
  children,
}: EarlierVersionsToggleProps) {
  const [expanded, setExpanded] = useState(false);

  return (
    <div className="section">
      <div>
        <Button
          size="sm"
          variant="ghost"
          aria-expanded={expanded}
          onClick={() => setExpanded((prev) => !prev)}
        >
          {expanded
            ? "Hide earlier versions"
            : `Show earlier versions (${count})`}
        </Button>
      </div>
      {expanded && <div className="section">{children}</div>}
    </div>
  );
}
