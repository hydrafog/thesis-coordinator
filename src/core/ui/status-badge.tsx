import React from "react";

export type StatusKey =
  | "submitted"
  | "approved"
  | "rejected"
  | "changes-requested"
  | "draft"
  | "needs-work"
  | "ok"
  | "pending"
  | "complete"
  | "waiting"
  | "missing"
  | "finalized"
  | "full"
  | "locked"
  | "superseded";

export type Tone = "info" | "success" | "danger" | "warning" | "neutral";

export interface StatusMeta {
  label: string;
  tone: Tone;
}

export const STATUS_MAP: Record<StatusKey, StatusMeta> = {
  submitted: { label: "Submitted", tone: "info" },
  approved: { label: "Approved", tone: "success" },
  rejected: { label: "Rejected", tone: "danger" },
  "changes-requested": { label: "Needs edits", tone: "warning" },
  draft: { label: "Draft", tone: "neutral" },
  "needs-work": { label: "Needs edits", tone: "warning" },
  ok: { label: "OK", tone: "success" },
  pending: { label: "Pending", tone: "neutral" },
  complete: { label: "Done", tone: "success" },
  waiting: { label: "Waiting", tone: "neutral" },
  missing: { label: "Missing", tone: "danger" },
  finalized: { label: "Finalized", tone: "success" },
  full: { label: "Full", tone: "neutral" },
  locked: { label: "Final, locked", tone: "info" },
  superseded: { label: "Superseded", tone: "warning" },
};

export interface StatusBadgeProps extends React.HTMLAttributes<HTMLSpanElement> {
  status: string;
  tone?: Tone;
  label?: string;
}

export function StatusBadge({
  status,
  tone,
  label,
  className = "",
  children,
  ...props
}: StatusBadgeProps) {
  const key = status.toLowerCase() as StatusKey;
  const entry = STATUS_MAP[key] as StatusMeta | undefined;
  const resolvedTone = tone ?? entry?.tone ?? "neutral";
  const resolvedLabel = label ?? entry?.label ?? status;

  return (
    <span
      className={`badge ${className}`.trim()}
      data-tone={resolvedTone}
      {...props}
    >
      {children ?? resolvedLabel}
    </span>
  );
}

export const Badge = StatusBadge;
