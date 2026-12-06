import {
  COORDINATOR_NAME,
  ROLES,
  STUDENT_NAME,
} from "../config/constants.js";
import { esc } from "../core/html.js";
import { formatShortDate } from "../core/format.js";
import {
  activeTopicOf,
  awaitingDecision,
  coordinatorByName,
  milestonesOf,
  openMilestonesByDue,
  supervisedStudents,
  usedPlaces,
} from "../core/selectors.js";
import { avatarMarkup } from "../components/avatar.js";
import { badge } from "../components/badge.js";
import { button } from "../components/button.js";
import { dateChip } from "../components/date-chip.js";
import { emptyState } from "../components/empty-state.js";
import { icon } from "../components/icon.js";
import { metric } from "../components/metric.js";
import { person } from "../components/person.js";
import { brailleBar, placesMeter } from "../components/progress.js";
import { sectionHeading } from "../components/section-heading.js";

function milestoneTreeCard(topic, milestones) {
  const done = milestones.filter((item) => item.done).length;
  const total = milestones.length;
  const pct = total > 0 ? Math.round((done / total) * 100) : 0;
  const branches = milestones
    .map(
      (item) => `<li class="tree-branch">
  <button class="tree-check" type="button" data-action="toggle-milestone" data-id="${esc(item.id)}" aria-pressed="${item.done}">
    <span class="tree-check__left">
      <span class="tree-check__box" aria-hidden="true">${item.done ? icon("i-checkbox-fill", true) : ""}</span>
      <span class="tree-check__label">${esc(item.name)}</span>
    </span>
    <span class="mono muted">${esc(formatShortDate(item.due))}</span>
  </button>
</li>`,
    )
    .join("");
  return `<article class="card">
  <div class="card__head">
    <div class="card__identity">
      <span class="card__icon" aria-hidden="true">${icon("i-book-2-line", true)}</span>
      <h2 class="card__title">${esc(topic.title)}</h2>
    </div>
    ${button({ label: "Open files and drafts", action: "open-inspector", id: "resources", size: "btn--icon", iconOnly: true, icon: icon("i-folder-2-line", true) })}
  </div>
  <div class="milestone-bar">
    <span class="milestone-bar__count">${icon("i-check-circle-line", true)}<span>${done} of ${total}</span></span>
    <div class="milestone-bar__track">${brailleBar({ label: "Milestone completion", value: done, max: total || 1 })}</div>
    <span class="mono muted">${pct}%</span>
  </div>
  <ul class="tree-list">${branches}</ul>
  <div class="milestone-meta">
    <div class="milestone-meta__group">
      <span class="milestone-meta__item">${icon("i-flag-2-line", true)}<span>Pace</span>${badge("on-track")}</span>
      <span class="milestone-meta__item">${icon("i-sandglass-line", true)}<span>Status</span>${badge(done === total && total > 0 ? "complete" : "in-progress")}</span>
    </div>
    <div class="avatar-chips">
      <span class="avatar-chip">${avatarMarkup(STUDENT_NAME, "sm")}<span>Clara</span></span>
      <span class="avatar-chip">${avatarMarkup(topic.coordinator, "sm")}<span>Dr. Jones</span></span>
    </div>
  </div>
</article>`;
}

function chapterProgressCard(chapters) {
  const rows = chapters
    .map(
      (chapter) => `<div class="chapter-row">
  <div class="chapter-row__head">
    <span class="chapter-row__title">${esc(chapter.title)}</span>
    <span class="mono muted">${chapter.pct}%</span>
  </div>
  ${brailleBar({ label: chapter.title, value: chapter.pct, max: 100, completed: chapter.pct >= 100 })}
</div>`,
    )
    .join("");
  return `<article class="card">
  <div class="card__head">
    <h2 class="section__label">Chapter progress</h2>
    ${button({ label: "Open my thesis", action: "go", id: "my-thesis", size: "btn--sm" })}
  </div>
  <div class="chapter-list">${rows}</div>
</article>`;
}

function studentOverview(state) {
  const topic = activeTopicOf(state, STUDENT_NAME);
  if (!topic) {
    return `<section class="card">${emptyState({
      title: "Choose a coordinator",
      text: "Find a supervisor with open slots and submit your thesis topic proposal.",
      action: button({
        label: "Browse coordinators",
        action: "go",
        id: "coordinators",
        variant: "btn--primary",
      }),
    })}</section>`;
  }
  const milestones = milestonesOf(state, STUDENT_NAME);
  return `<div class="stack">
  ${milestoneTreeCard(topic, milestones)}
  ${chapterProgressCard(state.chapters ?? [])}
</div>`;
}

function coordinatorOverview(state) {
  const coord = coordinatorByName(state, COORDINATOR_NAME);
  const used = usedPlaces(state, COORDINATOR_NAME);
  const pending = awaitingDecision(state, COORDINATOR_NAME);
  const due = openMilestonesByDue(
    state,
    supervisedStudents(state, COORDINATOR_NAME).map((item) => item.student),
  ).slice(0, 4);
  const decisions = pending.length
    ? `<div class="records">${pending
        .map(
          (proposal) => `<article class="record">
  <div class="record__main">${person(proposal.student, proposal.title)}</div>
  <div class="record__end">
    ${badge(proposal.status)}
    ${button({ label: "Inspect", action: "open-inspector", id: `proposal:${proposal.id}`, size: "btn--sm", icon: icon("i-layout-rightbar-open-line", true) })}
  </div>
</article>`,
        )
        .join("")}</div>`
    : emptyState({
        title: "No proposals awaiting a decision",
        text: "New topic proposals appear here when students submit them.",
      });
  const milestones = due.length
    ? `<div class="records">${due
        .map(
          (milestone) => `<article class="record">
  <div class="record__main">
    <span class="person__name">${esc(milestone.name)}</span>
    <span class="person__sub">${esc(milestone.student)}</span>
  </div>
  ${dateChip(milestone.due)}
</article>`,
        )
        .join("")}</div>`
    : emptyState({
        title: "No open milestones",
        text: "Milestones for supervised students appear here until complete.",
      });
  return `<div class="stack">
  <section class="card">
    <div class="metrics">
      ${metric({ label: "Supervised", value: used, unit: `of ${coord.quota}`, meter: placesMeter(used, coord.quota) })}
      ${metric({ label: "Pending proposals", value: pending.length })}
      ${metric({ label: "Open milestones", value: due.length })}
    </div>
    <div class="chapter-row">
      <div class="chapter-row__head">
        <span class="chapter-row__title">Supervision capacity (5–7 slots policy)</span>
        <span class="mono muted">${used} of ${coord.quota}</span>
      </div>
      ${brailleBar({ label: "Supervision capacity", value: used, max: coord.quota })}
    </div>
  </section>
  <section class="card">
    ${sectionHeading("Pending proposals", button({ label: "View all", action: "go", id: "students", size: "btn--sm" }))}
    ${decisions}
  </section>
  <section class="card">
    ${sectionHeading("Upcoming milestones", button({ label: "Add milestone", action: "add-milestone", size: "btn--sm", icon: icon("i-add-line", true) }))}
    ${milestones}
  </section>
</div>`;
}

export function renderOverview({ state }) {
  return state.role === ROLES.coordinator
    ? coordinatorOverview(state)
    : studentOverview(state);
}
