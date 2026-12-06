import { esc } from "../core/html.js";

const STATUS = Object.freeze({
  submitted: Object.freeze({ label: "Submitted", tone: "info" }),
  approved: Object.freeze({ label: "Approved", tone: "accent" }),
  rejected: Object.freeze({ label: "Rejected", tone: "danger" }),
  "changes-requested": Object.freeze({
    label: "Changes requested",
    tone: "warning",
  }),
  draft: Object.freeze({ label: "Draft", tone: "neutral" }),
  "needs-work": Object.freeze({ label: "Needs revision", tone: "warning" }),
  ok: Object.freeze({ label: "Approved", tone: "accent" }),
  pending: Object.freeze({ label: "Pending", tone: "neutral" }),
  complete: Object.freeze({ label: "Complete", tone: "success" }),
  "on-track": Object.freeze({ label: "On track", tone: "accent" }),
  "in-progress": Object.freeze({ label: "In progress", tone: "accent" }),
});

export function badge(status) {
  const entry = STATUS[status] ?? { label: status, tone: "neutral" };
  return `<span class="badge" role="status" data-tone="${entry.tone}">${esc(entry.label)}</span>`;
}
