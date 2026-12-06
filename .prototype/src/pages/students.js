import {
  COORDINATOR_NAME,
  OPEN_PROPOSAL_STATUSES,
} from "../config/constants.js";
import { esc } from "../core/html.js";
import { formatLongDate, plural } from "../core/format.js";
import {
  coordinatorByName,
  matchesQuery,
  milestonesOf,
  proposalsOf,
  supervisedStudents,
  usedPlaces,
} from "../core/selectors.js";
import { badge } from "../components/badge.js";
import { button } from "../components/button.js";
import { emptyState } from "../components/empty-state.js";
import { icon } from "../components/icon.js";
import { person } from "../components/person.js";
import { brailleBar } from "../components/progress.js";
import { sectionHeading } from "../components/section-heading.js";

function filterMatches(proposal, filterKey) {
  if (filterKey === "needs-action") {
    return OPEN_PROPOSAL_STATUSES.includes(proposal.status);
  }
  if (filterKey === "current") {
    return proposal.status === "approved";
  }
  return proposal.status === "rejected";
}

function renderRosterTab(state, ui) {
  const all = proposalsOf(state, COORDINATOR_NAME);
  const counts = {
    "needs-action": all.filter((p) => filterMatches(p, "needs-action")).length,
    current: all.filter((p) => filterMatches(p, "current")).length,
    archive: all.filter((p) => filterMatches(p, "archive")).length,
  };
  const filters = [
    { key: "needs-action", label: `Needs action (${counts["needs-action"]})` },
    { key: "current", label: `Current students (${counts.current})` },
    { key: "archive", label: `Archive (${counts.archive})` },
  ];
  const activeFilter = counts[ui.proposalFilter] !== undefined ? ui.proposalFilter : "needs-action";
  const visible = all.filter(
    (proposal) =>
      filterMatches(proposal, activeFilter) &&
      matchesQuery(ui.query, [
        proposal.student,
        proposal.title,
        proposal.group ?? "",
        proposal.status,
      ]),
  );

  const filterButtons = filters
    .map(
      (f) =>
        `<button class="tab" type="button" data-action="filter" data-id="${esc(f.key)}" aria-pressed="${activeFilter === f.key}">${esc(f.label)}</button>`,
    )
    .join("");

  const rows = visible
    .map((proposal) => {
      const milestones = milestonesOf(state, proposal.student);
      const done = milestones.filter((m) => m.done).length;
      const progressText =
        proposal.status === "approved" && milestones.length
          ? `${done} of ${milestones.length}`
          : "—";
      return `<tr>
  <td>${person(proposal.student, proposal.group ? `Group ${proposal.group}` : "", "sm")}</td>
  <td>${esc(proposal.title)}</td>
  <td>${badge(proposal.status)}</td>
  <td class="mono">${esc(progressText)}</td>
  <td>${button({ label: "View details", action: "open-inspector", id: `proposal:${proposal.id}`, size: "btn--sm", icon: icon("i-layout-rightbar-open-line", true) })}</td>
</tr>`;
    })
    .join("");

  const body = all.length === 0
    ? `<section class="card">${emptyState({
        title: "No students yet",
        text: "When students send thesis requests, they appear here.",
      })}</section>`
    : visible.length
      ? `<div class="table-wrap"><table class="table">
  <thead>
    <tr>
      <th scope="col">Student</th>
      <th scope="col">Topic</th>
      <th scope="col">Status</th>
      <th scope="col">Milestones</th>
      <th scope="col">Details</th>
    </tr>
  </thead>
  <tbody>${rows}</tbody>
</table></div>`
      : `<section class="card">${emptyState({
          title: ui.query ? "No matching students" : "Nothing in this view",
          text: ui.query
            ? "Try a different name or clear the search."
            : "Switch filters above to see other students.",
        })}</section>`;

  return `<div class="toolbar">
  <div class="tabs" role="group" aria-label="Filter students">${filterButtons}</div>
  <label class="search-field" for="students-search">
    <span class="sr-only">Search student or topic</span>
    ${icon("i-search-line", true)}
    <input class="input" id="students-search" type="search" data-input="search" value="${esc(ui.query)}" placeholder="Search student or topic" autocomplete="off">
  </label>
</div>
${body}`;
}

function renderFeedbackTab(state) {
  const supervised = supervisedStudents(state, COORDINATOR_NAME);
  const studentNames = supervised.map((item) => item.student);
  const milestones = state.milestones
    .filter((item) => studentNames.includes(item.student))
    .sort((a, b) => a.due.localeCompare(b.due));
  const reviews = state.reviews.filter((item) =>
    studentNames.includes(item.student),
  );
  const doneCount = milestones.filter((item) => item.done).length;

  const feedback = reviews.length
    ? `<div class="records">${reviews
        .map(
          (review) => `<article class="review">
  <div class="review__head">
    ${person(review.student, review.chapter, "sm")}
    ${badge(review.status)}
  </div>
  <p class="review__comment">${esc(review.comment)}</p>
  <div class="cluster">
    ${button({ label: "Edit feedback", action: "edit-review", id: review.id, size: "btn--sm" })}
    ${button({ label: "Message", action: "open-chat", id: review.student, variant: "btn--ghost", size: "btn--sm", icon: icon("i-chat-1-line", true) })}
  </div>
</article>`,
        )
        .join("")}</div>`
    : emptyState({
        title: "No chapter feedback yet",
        text: "Chapter reviews appear here once a supervised student submits a draft.",
      });

  const milestoneList = milestones.length
    ? `<div class="milestones">${milestones
        .map(
          (milestone) => `<div class="milestone">
  <div class="milestone__info">
    <span class="person__name">${esc(milestone.name)}</span>
    <span class="person__sub">${esc(milestone.student)}, due ${esc(formatLongDate(milestone.due))}</span>
  </div>
  <div class="milestone__actions">
    ${badge(milestone.done ? "complete" : "pending")}
    ${button({ label: milestone.done ? "Reopen" : "Mark done", action: "toggle-milestone", id: milestone.id, size: "btn--sm" })}
  </div>
</div>`,
        )
        .join("")}</div>`
    : emptyState({
        title: "No student deadlines yet",
        text: "Add a deadline for a supervised student to track progress.",
      });

  return `<div class="stack">
  <section class="card">
    ${sectionHeading("Chapter feedback", `<span class="section__count">${plural(reviews.length, "review")}</span>`)}
    ${feedback}
  </section>
  <section class="card">
    ${sectionHeading("Student deadlines", studentNames.length ? button({ label: "Add deadline", action: "add-milestone", variant: "btn--primary", size: "btn--sm", icon: icon("i-add-line", true) }) : "")}
    ${
      milestones.length
        ? `<div class="chapter-row">
      <div class="chapter-row__head">
        <span class="chapter-row__title">Completed deadlines</span>
        <span class="mono muted">${doneCount} of ${milestones.length}</span>
      </div>
      ${brailleBar({ label: "Student deadlines completed", value: doneCount, max: milestones.length })}
    </div>`
        : ""
    }
    ${milestoneList}
  </section>
</div>`;
}

export function renderStudents({ state, ui }) {
  const coord = coordinatorByName(state, COORDINATOR_NAME);
  const used = usedPlaces(state, COORDINATOR_NAME);
  const activeTab = ui.studentsTab === "feedback" ? "feedback" : "roster";

  return `<div class="stack">
  <div class="toolbar">
    <div class="tabs" role="tablist" aria-label="My Students views">
      <button class="tab" type="button" role="tab" data-action="students-tab" data-id="roster" aria-selected="${activeTab === "roster"}" aria-pressed="${activeTab === "roster"}">Requests &amp; Students</button>
      <button class="tab" type="button" role="tab" data-action="students-tab" data-id="feedback" aria-selected="${activeTab === "feedback"}" aria-pressed="${activeTab === "feedback"}">Chapter Feedback &amp; Deadlines</button>
    </div>
    <span class="mono muted">${used} of ${coord.quota} students</span>
  </div>
  ${activeTab === "feedback" ? renderFeedbackTab(state) : renderRosterTab(state, ui)}
</div>`;
}
