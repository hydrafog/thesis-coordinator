import { COORDINATOR_NAME } from "../config/constants.js";
import { esc } from "../core/html.js";
import { formatLongDate } from "../core/format.js";
import { supervisedStudents } from "../core/selectors.js";
import { badge } from "../components/badge.js";
import { button } from "../components/button.js";
import { emptyState } from "../components/empty-state.js";
import { icon } from "../components/icon.js";
import { person } from "../components/person.js";
import { brailleBar } from "../components/progress.js";
import { sectionHeading } from "../components/section-heading.js";

export function renderReview({ state }) {
  const supervisedProposals = supervisedStudents(state, COORDINATOR_NAME);
  const students = supervisedProposals.map((proposal) => proposal.student);
  const milestones = state.milestones
    .filter((item) => students.includes(item.student))
    .sort((a, b) => a.due.localeCompare(b.due));
  const reviews = state.reviews.filter((item) =>
    students.includes(item.student),
  );
  const doneMilestones = milestones.filter((item) => item.done).length;
  const feedback = reviews.length
    ? `<div class="records">${reviews
        .map(
          (review) => `<article class="review">
  <div class="review__head">
    ${person(review.student, review.chapter, "md")}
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
        title: "No chapter reviews yet",
        text: "Chapter feedback appears here once a supervised student uploads a chapter.",
      });
  const milestoneList = milestones.length
    ? `<div class="milestones">${milestones
        .map(
          (milestone) => `<div class="milestone">
  <div class="milestone__info">
    <span class="person__name">${esc(milestone.name)}</span>
    <span class="person__sub">${esc(milestone.student)} · due ${esc(formatLongDate(milestone.due))}</span>
  </div>
  <div class="milestone__actions">
    ${badge(milestone.done ? "complete" : "pending")}
    ${button({ label: milestone.done ? "Reopen" : "Mark complete", action: "toggle-milestone", id: milestone.id, size: "btn--sm" })}
  </div>
</div>`,
        )
        .join("")}</div>`
    : emptyState({
        title: "No milestones yet",
        text: "Add a milestone for a supervised student to track progress.",
      });
  return `<div class="stack">
  <section class="card">
    ${sectionHeading("Chapter feedback", `<span class="section__count">${reviews.length} chapters</span>`)}
    ${feedback}
  </section>
  <section class="card">
    ${sectionHeading("Cohort milestones", button({ label: "Add milestone", action: "add-milestone", variant: "btn--primary", size: "btn--sm", icon: icon("i-add-line", true) }))}
    <div class="chapter-row">
      <div class="chapter-row__head">
        <span class="chapter-row__title">Completed milestones</span>
        <span class="mono muted">${doneMilestones} of ${milestones.length}</span>
      </div>
      ${brailleBar({ label: "Cohort milestone completion", value: doneMilestones, max: milestones.length || 1 })}
    </div>
    ${milestoneList}
  </section>
</div>`;
}
