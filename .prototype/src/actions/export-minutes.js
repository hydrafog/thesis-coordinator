import { COMMITTEE_MEMBERS } from "../config/constants.js";
import { averageGrade, formatLongDate, todayIso } from "../core/format.js";
import { gradeRecord } from "../core/selectors.js";

function safeSlug(value) {
  const slug = String(value ?? "student")
    .trim()
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]+/gu, "-")
    .replace(/^-+|-+$/g, "");
  return slug || "student";
}

export function exportMinutes(state, student) {
  const record = gradeRecord(state, student);
  if (!record.closed) {
    return {
      changed: false,
      message: "Close grading before exporting minutes.",
    };
  }
  const slot = state.slots.find((item) => item.student === student);
  const lines = [
    "THESIS DEFENSE MINUTES",
    `Student: ${student}`,
    slot ? `Committee: ${slot.committee}, Room ${slot.room}` : "Committee: Assigned",
    `Date: ${formatLongDate(todayIso())}`,
    "",
    ...COMMITTEE_MEMBERS.map(
      (member, index) =>
        `${member}: ${Number(record.values[index]).toFixed(2)}`,
    ),
    "",
    `Final average: ${averageGrade(record.values)}`,
    "Status: finalized",
    "",
  ];
  const url = globalThis.URL.createObjectURL(
    new Blob([lines.join("\n")], { type: "text/plain;charset=utf-8" }),
  );
  const anchor = globalThis.document.createElement("a");
  anchor.href = url;
  anchor.download = `defense-minutes-${safeSlug(student)}.txt`;
  anchor.click();
  globalThis.setTimeout(() => globalThis.URL.revokeObjectURL(url), 1500);
  return { changed: false, message: "Defense minutes downloaded." };
}
