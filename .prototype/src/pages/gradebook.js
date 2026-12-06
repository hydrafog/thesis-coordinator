import {
  CANDIDATE_STUDENTS,
  COMMITTEE_MEMBERS,
  ROLES,
  STUDENT_NAME,
} from "../config/constants.js";
import { esc } from "../core/html.js";
import { averageGrade } from "../core/format.js";
import { gradeRecord } from "../core/selectors.js";
import { badge } from "../components/badge.js";
import { button } from "../components/button.js";
import { person } from "../components/person.js";
import { sectionHeading } from "../components/section-heading.js";
import { isGrade } from "../core/validation.js";

function studentView(state) {
  const record = gradeRecord(state, STUDENT_NAME);
  const result = record.closed
    ? `<p class="grades__result">${esc(averageGrade(record.values))}</p><p class="muted">Final committee average out of 10</p>`
    : `<p class="card__lead">Your final grade will appear here once the three-member defense committee closes grading.</p>`;
  return `<div class="stack">
  <section class="card">
    ${sectionHeading("Defense outcome", record.closed ? badge("approved") : badge("pending"))}
    ${result}
  </section>
</div>`;
}

export function renderGradebook({ state, ui }) {
  if (state.role === ROLES.student) {
    return studentView(state);
  }
  const student = ui.gradeStudent;
  const record = gradeRecord(state, student);
  const valid = record.values.filter(isGrade).length;
  const members = COMMITTEE_MEMBERS.map((name, index) => {
    const value = record.values[index] ?? "";
    return `<div class="grades__row">
  ${person(name, index === 0 ? "Committee president" : "Committee member", "md")}
  <div class="field">
    <label class="field__label" for="grade-member-${index}">Grade (1–10)</label>
    <input class="input mono" id="grade-member-${index}" type="number" min="1" max="10" step="0.01" value="${esc(value)}" data-change="grade-input" data-index="${index}"${record.closed ? " disabled" : ""}>
  </div>
</div>`;
  }).join("");
  const studentOptions = CANDIDATE_STUDENTS.map(
    (name) =>
      `<option${name === student ? " selected" : ""}>${esc(name)}</option>`,
  ).join("");
  const closeButton = record.closed
    ? `<span class="mono muted">Grades locked</span>${button({ label: "Export minutes", action: "export-minutes", id: student, variant: "btn--primary", size: "btn--sm" })}`
    : button({
        label: "Close grading",
        action: "close-grading",
        id: student,
        variant: "btn--primary",
        disabled: valid !== COMMITTEE_MEMBERS.length,
      });
  return `<div class="stack">
  <section class="card">
    ${sectionHeading("Committee grading", `<span class="mono muted">Average: ${esc(averageGrade(record.values))}</span>`)}
    <div class="field">
      <label class="field__label" for="grade-student">Candidate</label>
      <select class="select" id="grade-student" data-change="grade-student">${studentOptions}</select>
    </div>
    <div class="grades">${members}</div>
    <div class="cluster">${closeButton}</div>
  </section>
</div>`;
}
