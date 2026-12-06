import { ROLES, STUDENT_NAME } from "../config/constants.js";
import { esc } from "../core/html.js";
import { formatShortDate, formatWeekday } from "../core/format.js";
import {
  documentsOf,
  matchesQuery,
  sortedSlots,
} from "../core/selectors.js";
import { badge } from "../components/badge.js";
import { emptyState } from "../components/empty-state.js";
import { icon } from "../components/icon.js";
import { person } from "../components/person.js";
import { brailleBar } from "../components/progress.js";
import { sectionHeading } from "../components/section-heading.js";

function agendaMarkup(slots) {
  const days = [...new Set(slots.map((slot) => slot.day))];
  return days
    .map((day) => {
      const entries = slots
        .filter((slot) => slot.day === day)
        .map(
          (slot) => `<div class="agenda__entry">
  <time class="agenda__time" datetime="${esc(slot.day)}T${esc(slot.time)}">${esc(slot.time)}</time>
  <div class="agenda__info">${person(slot.student, `${slot.committee} · Room ${slot.room}`, "sm")}</div>
  <span class="mono muted">${esc(slot.duration)} min</span>
</div>`,
        )
        .join("");
      return `<section class="agenda__day">
  <h3 class="agenda__date">${esc(formatShortDate(day))} · ${esc(formatWeekday(day))}</h3>
  ${entries}
</section>`;
    })
    .join("");
}

function studentDefenseReadiness(state) {
  const docs = documentsOf(state, STUDENT_NAME);
  const slot = state.slots.find((item) => item.student === STUDENT_NAME);
  const items = [
    {
      label: "Assignment & approval record",
      pct: docs.assignment ? 100 : 0,
      note: docs.assignment ? "Complete (100%)" : "Pending (0%)",
    },
    {
      label: "Locked final thesis (PDF)",
      pct: docs.final ? 100 : 75,
      note: docs.final ? `Recorded (${docs.final})` : "Pending lock (75%)",
    },
    {
      label: "Similarity report (accepted)",
      pct: docs.similarity ?? 40,
      note: `Pending check (${docs.similarity ?? 40}%)`,
    },
    {
      label: "Coordinator report (PDF)",
      pct: docs.coordinatorReport ?? 0,
      note: "After lock (0%)",
    },
  ];
  const rows = items
    .map(
      (item) => `<div class="chapter-row">
  <div class="chapter-row__head">
    <span class="chapter-row__title">${esc(item.label)}</span>
    <span class="mono muted">${esc(item.note)}</span>
  </div>
  ${brailleBar({ label: item.label, value: item.pct, max: 100, completed: item.pct >= 100 })}
</div>`,
    )
    .join("");
  const slotCard = slot
    ? `<article class="card">
  ${sectionHeading("20-minute defense slot", badge("approved"))}
  ${agendaMarkup([slot])}
</article>`
    : `<article class="card">
  <div class="split">
    <h2 class="section__label">20-minute defense slot</h2>
    <span class="mono muted">Assigned after verification</span>
  </div>
  <p class="card__lead">Once all four mandatory dossier items are verified by the secretariat, your 20-minute defense slot, room, and examination committee will appear here.</p>
</article>`;
  return `<div class="stack">
  <article class="card">
    ${sectionHeading("Defense dossier (4 mandatory items)", badge("draft"))}
    <div class="chapter-list">${rows}</div>
  </article>
  ${slotCard}
</div>`;
}

export function renderSchedule({ state, ui }) {
  if (state.role === ROLES.student) {
    return studentDefenseReadiness(state);
  }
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
  const agenda = slots.length
    ? agendaMarkup(slots)
    : emptyState({
        title: "No defense sessions",
        text: ui.query
          ? "No sessions match your search."
          : "No defense slots are published yet.",
      });
  return `<div class="stack">
  <div class="toolbar">
    ${sectionHeading("20-minute defense sessions", `<span class="section__count">${slots.length} ${slots.length === 1 ? "slot" : "slots"}</span>`)}
    <label class="search-field" for="schedule-search">
      <span class="sr-only">Search schedule</span>
      ${icon("i-search-line", true)}
      <input class="input" id="schedule-search" type="search" data-input="search" value="${esc(ui.query)}" placeholder="Search student, room, or committee" autocomplete="off">
    </label>
  </div>
  <section class="card">
    <div class="agenda">${agenda}</div>
  </section>
</div>`;
}
