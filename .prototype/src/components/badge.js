import { esc } from "../core/html.js";

const STATUS = Object.freeze({
  submitted: Object.freeze({ label: "Submitted", tone: "info" }),
  approved: Object.freeze({ label: "Approved", tone: "accent" }),
  rejected: Object.freeze({ label: "Rejected", tone: "danger" }),
  "changes-requested": Object.freeze({
    label: "Needs revision",
    tone: "warning",
  }),
  draft: Object.freeze({ label: "In progress", tone: "neutral" }),
  "needs-work": Object.freeze({ label: "Needs revision", tone: "warning" }),
  ok: Object.freeze({ label: "Approved", tone: "accent" }),
  pending: Object.freeze({ label: "Pending", tone: "neutral" }),
  complete: Object.freeze({ label: "Done", tone: "success" }),
  finalized: Object.freeze({ label: "Finalized", tone: "accent" }),
  waiting: Object.freeze({ label: "Waiting for check", tone: "info" }),
  missing: Object.freeze({ label: "Not uploaded", tone: "neutral" }),
});

export function badge(status) {
  const entry = STATUS[status] ?? { label: status, tone: "neutral" };
  return `<span class="badge" data-tone="${entry.tone}">${esc(entry.label)}</span>`;
}
