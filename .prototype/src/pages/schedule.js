import {
  CANDIDATE_STUDENTS,
  COMMITTEE_MEMBERS,
  COMMITTEE_SIZE,
  ROLES,
  STUDENT_NAME,
} from "../config/constants.js";
import { esc } from "../core/html.js";
import {
  averageGrade,
  formatShortDate,
  formatWeekday,
  plural,
} from "../core/format.js";
import {
  documentsOf,
  gradeRecord,
  matchesQuery,
  sortedSlots,
} from "../core/selectors.js";
import { badge } from "../components/badge.js";
import { button } from "../components/button.js";
import { emptyState } from "../components/empty-state.js";
import { icon } from "../components/icon.js";
import { person } from "../components/person.js";
import { sectionHeading } from "../components/section-heading.js";
import { isGrade } from "../core/validation.js";

function studentDefenseAndGrade(state) {
  const docs = documentsOf(state, STUDENT_NAME);
  const slot = state.slots.find((item) => item.student === STUDENT_NAME);
  const record = gradeRecord(state, STUDENT_NAME);

  const items = [
    {
      label: "Signed topic approval record",
      status: docs.assignment ? "complete" : "missing",
      extra: "",
    },
    {
      label: "Final thesis (PDF)",
      status: docs.final ? "complete" : "missing",
      extra: docs.final
        ? `<span class="mono muted">${esc(docs.final)}</span>`
        : `<label class="btn btn--primary btn--sm file-picker" for="final-file">${icon("i-upload-line", true)}<span>Upload final PDF</span><input class="sr-only" id="final-file" type="file" accept=".pdf" data-change="upload-final"></label>`,
    },
    {
      label: "Similarity check",
      status: docs.similarity === "complete" ? "complete" : "waiting",
      extra: "",
    },
    {
      label: "Advisor report",
      status: docs.coordinatorReport === "complete" ? "complete" : "missing",
      extra: "",
    },
  ];

  const checklistRows = items
    .map(
      (item) => `<div class="record">
  <div class="record__main">
    <span class="person__name">${esc(item.label)}</span>
  </div>
  <div class="record__end">
    ${item.extra}
    ${badge(item.status)}
  </div>
</div>`,
    )
    .join("");

  const slotCard = slot
    ? `<article class="card">
  ${sectionHeading("Defense time & room", badge("approved"))}
  <div class="agenda__entry">
    <time class="agenda__time" datetime="${esc(slot.day)}T${esc(slot.time)}">${esc(formatShortDate(slot.day))}, ${esc(slot.time)}</time>
    <div class="agenda__info">
      <span class="person__name">${esc(slot.committee)}, Room ${esc(slot.room)}</span>
      <span class="person__sub">${esc(formatWeekday(slot.day))}, ${esc(slot.duration)} minutes</span>
    </div>
  </div>
</article>`
    : `<article class="card">
  ${sectionHeading("Defense time & room", `<span class="mono muted">Assigned after verification</span>`)}
  <p class="card__lead">Once all four required items are verified, your 20-minute defense slot, room, and committee appear here.</p>
</article>`;

  const gradeCard = `<article class="card">
  ${sectionHeading("Final grade", record.closed ? badge("finalized") : badge("pending"))}
  ${
    record.closed
      ? `<p class="grades__result">${esc(averageGrade(record.values))} <span class="metric__unit">out of 10</span></p><p class="muted-block">Final ${COMMITTEE_SIZE}-member committee average.</p>`
      : `<p class="card__lead">Your final grade will appear here after the defense committee closes grading.</p>`
  }
</article>`;

  return `<div class="stack">
  <article class="card">
    ${sectionHeading("Required before defense", `<span class="section__count">${items.filter((i) => i.status === "complete").length} of 4 done</span>`)}
    <div class="records">${checklistRows}</div>
  </article>
  ${slotCard}
  ${gradeCard}
</div>`;
}

function advisorScheduleTab(state, ui) {
  const slots = sortedSlots(
    state.slots.filter((slot) =>
      matchesQuery(ui.query, [
        slot.student,
        slot.day,
        slot.time,
        slot.room,
        slot.committee,
      ]),
    ),
  );
  const rows = slots
    .map(
      (slot) => `<tr>
  <td><div class="meta-pills"><span class="meta-pill">${esc(formatShortDate(slot.day))}</span><span class="meta-pill">${esc(slot.time)}</span><span class="meta-pill">${esc(slot.duration)} min</span></div></td>
  <td>${person(slot.student, "", "sm")}</td>
  <td>${esc(slot.committee)}</td>
  <td class="mono">Room ${esc(slot.room)}</td>
  <td>${button({ label: "Grade", action: "grade-candidate", id: slot.student, size: "btn--sm" })}</td>
</tr>`,
    )
    .join("");

  const body =
    state.slots.length === 0
      ? `<section class="card">${emptyState({
          title: "No defense slots scheduled",
          text: "Published 20-minute defense sessions appear here.",
        })}</section>`
      : slots.length
        ? `<div class="table-wrap"><table class="table">
  <thead>
    <tr>
      <th scope="col">Date &amp; time</th>
      <th scope="col">Student</th>
      <th scope="col">Committee</th>
      <th scope="col">Room</th>
      <th scope="col">Grading</th>
    </tr>
  </thead>
  <tbody>${rows}</tbody>
</table></div>`
        : `<section class="card">${emptyState({
            title: "No matching sessions",
            text: "Clear the search to view all defense slots.",
          })}</section>`;

  return `<div class="toolbar">
  <span class="mono muted">${plural(slots.length, "defense slot")}</span>
  <label class="search-field" for="schedule-search">
    <span class="sr-only">Search schedule</span>
    ${icon("i-search-line", true)}
    <input class="input" id="schedule-search" type="search" data-input="search" value="${esc(ui.query)}" placeholder="Search student, room, or committee" autocomplete="off">
  </label>
</div>
${body}`;
}

function advisorGradingTab(state, ui) {
  const candidates = CANDIDATE_STUDENTS;
  if (!candidates.length) {
    return `<section class="card">${emptyState({
      title: "No candidates to grade",
      text: "Students scheduled for defense appear here.",
    })}</section>`;
  }
  const student = candidates.includes(ui.gradeStudent)
    ? ui.gradeStudent
    : candidates[0];
  const record = gradeRecord(state, student);
  const valid = record.values.filter(isGrade).length;

  const candidateOptions = candidates
    .map((name) => {
      const rec = gradeRecord(state, name);
      const status = rec.closed ? "Finalized" : "Pending";
      return `<option value="${esc(name)}"${name === student ? " selected" : ""}>${esc(name)} (${status})</option>`;
    })
    .join("");

  const members = COMMITTEE_MEMBERS.map((name, index) => {
    const value = record.values[index] ?? "";
    return `<div class="grades__row">
  ${person(name, index === 0 ? "Committee chair" : "Committee member", "sm")}
  <div class="field">
    <label class="field__label" for="grade-member-${index}">Grade (1–10)</label>
    <input class="input mono" id="grade-member-${index}" type="number" min="1" max="10" step="0.01" value="${esc(value)}" data-change="grade-input" data-index="${index}"${record.closed ? " disabled" : ""}>
  </div>
</div>`;
  }).join("");

  const avgNote =
    valid === COMMITTEE_SIZE
      ? `Average ${averageGrade(record.values)} out of 10`
      : `${valid} of ${COMMITTEE_SIZE} grades entered`;

  const actionRow = record.closed
    ? `<div class="cluster">${badge("finalized")}${button({ label: "Export minutes", action: "export-minutes", id: student, variant: "btn--primary", size: "btn--sm" })}</div>`
    : `<div class="cluster">
  ${button({ label: "Close grading", action: "confirm-close-grading", id: student, variant: "btn--danger", disabled: valid !== COMMITTEE_SIZE })}
  ${valid !== COMMITTEE_SIZE ? `<span class="muted">Enter all ${COMMITTEE_SIZE} grades to close and lock.</span>` : ""}
</div>`;

  return `<section class="card">
  ${sectionHeading("Committee grading", `<span class="mono muted">${esc(avgNote)}</span>`)}
  <div class="field">
    <label class="field__label" for="grade-student">Candidate</label>
    <select class="select" id="grade-student" data-change="grade-student">${candidateOptions}</select>
  </div>
  <div class="grades">${members}</div>
  ${actionRow}
</section>`;
}

export function renderSchedule({ state, ui }) {
  if (state.role === ROLES.student) {
    return studentDefenseAndGrade(state);
  }
  const activeTab = ui.defenseTab === "grading" ? "grading" : "schedule";
  return `<div class="stack">
  <div class="tabs" role="tablist" aria-label="Defense views">
    <button class="tab" type="button" role="tab" data-action="defense-tab" data-id="schedule" aria-selected="${activeTab === "schedule"}" aria-pressed="${activeTab === "schedule"}">Schedule</button>
    <button class="tab" type="button" role="tab" data-action="defense-tab" data-id="grading" aria-selected="${activeTab === "grading"}" aria-pressed="${activeTab === "grading"}">Grading</button>
  </div>
  ${activeTab === "grading" ? advisorGradingTab(state, ui) : advisorScheduleTab(state, ui)}
</div>`;
}
