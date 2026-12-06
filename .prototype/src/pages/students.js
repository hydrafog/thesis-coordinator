import { COORDINATOR_NAME } from "../config/constants.js";
import { esc } from "../core/html.js";
import { formatShortDate } from "../core/format.js";
import {
  awaitingDecision,
  coordinatorByName,
  freePlaces,
  matchesQuery,
  milestonesOf,
  proposalsOf,
  usedPlaces,
} from "../core/selectors.js";
import { badge } from "../components/badge.js";
import { button } from "../components/button.js";
import { emptyState } from "../components/empty-state.js";
import { icon } from "../components/icon.js";
import { metric } from "../components/metric.js";
import { person } from "../components/person.js";
import { brailleBar, placesMeter } from "../components/progress.js";

const FILTERS = Object.freeze([
  { key: "all", label: "All" },
  { key: "submitted", label: "Pending" },
  { key: "approved", label: "Supervised" },
  { key: "changes-requested", label: "Edits requested" },
  { key: "rejected", label: "Rejected" },
]);

function proposalCard(state, proposal) {
  const milestones = milestonesOf(state, proposal.student);
  const done = milestones.filter((item) => item.done).length;
  const pct =
    milestones.length > 0 ? Math.round((done / milestones.length) * 100) : 0;
  const isPending = ["submitted", "changes-requested"].includes(
    proposal.status,
  );
  const footer = isPending
    ? `<div class="proposal-card__actions">
  ${button({ label: "Approve", action: "decide", id: proposal.id, variant: "btn--primary", icon: icon("i-check-line", true), attrs: 'data-decision="approved"' })}
  ${button({ label: "Ask for edits", action: "decide", id: proposal.id, attrs: 'data-decision="changes-requested"' })}
  ${button({ label: "Reject", action: "decide", id: proposal.id, variant: "btn--ghost", attrs: 'data-decision="rejected"' })}
</div>`
    : proposal.status === "approved"
      ? `<div class="chapter-row">
  <div class="chapter-row__head">
    <span class="chapter-row__title">Supervision progress (${done} of ${milestones.length} milestones)</span>
    <span class="mono muted">${pct}%</span>
  </div>
  ${brailleBar({ label: `${proposal.student} milestone progress`, value: done, max: milestones.length || 1 })}
</div>
<div class="proposal-card__actions">
  ${button({ label: "Message", action: "open-chat", id: proposal.student, size: "btn--sm", icon: icon("i-chat-1-line", true) })}
  ${button({ label: "Chapter review", action: "go", id: "review", size: "btn--sm", icon: icon("i-document-2-line", true) })}
</div>`
      : "";
  return `<article class="proposal-card">
  <div class="proposal-card__head">
    ${person(proposal.student, `${proposal.title}${proposal.group ? ` · ${proposal.group}` : ""}`, "lg")}
    <div class="record__end">
      ${badge(proposal.status)}
      <span class="mono muted">${esc(formatShortDate(proposal.updated))}</span>
      ${button({ label: `Inspect ${proposal.student}`, action: "open-inspector", id: `proposal:${proposal.id}`, size: "btn--icon", iconOnly: true, icon: icon("i-layout-rightbar-open-line", true) })}
    </div>
  </div>
  ${footer}
</article>`;
}

export function renderStudents({ state, ui }) {
  const coordinator = coordinatorByName(state, COORDINATOR_NAME);
  const used = usedPlaces(state, COORDINATOR_NAME);
  const all = proposalsOf(state, COORDINATOR_NAME);
  const visible = all.filter(
    (proposal) =>
      (ui.proposalFilter === "all" || proposal.status === ui.proposalFilter) &&
      matchesQuery(ui.query, [
        proposal.student,
        proposal.title,
        proposal.status,
      ]),
  );
  const tabs = FILTERS.map(
    (filter) =>
      `<button class="tab" type="button" data-action="filter" data-id="${esc(filter.key)}" aria-pressed="${ui.proposalFilter === filter.key}">${esc(filter.label)}</button>`,
  ).join("");
  const list = visible.length
    ? `<div class="stack">${visible.map((proposal) => proposalCard(state, proposal)).join("")}</div>`
    : `<section class="card">${emptyState({
        title: "No students match this filter",
        text: "Choose another filter or clear the search.",
      })}</section>`;
  return `<div class="stack">
  <section class="card">
    <div class="metrics">
      ${metric({ label: "Awaiting decision", value: awaitingDecision(state, COORDINATOR_NAME).length })}
      ${metric({ label: "Supervised", value: used, unit: `of ${coordinator.quota}`, meter: placesMeter(used, coordinator.quota) })}
      ${metric({ label: "Open slots", value: freePlaces(state, COORDINATOR_NAME) })}
    </div>
  </section>
  <div class="toolbar">
    <div class="tabs" role="group" aria-label="Filter students">${tabs}</div>
    <label class="search-field" for="students-search">
      <span class="sr-only">Search student or topic</span>
      ${icon("i-search-line", true)}
      <input class="input" id="students-search" type="search" data-input="search" value="${esc(ui.query)}" placeholder="Search student or topic" autocomplete="off">
    </label>
  </div>
  ${list}
</div>`;
}
