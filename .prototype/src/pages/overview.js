import { COORDINATOR_NAME } from "../config/constants.js";
import { esc } from "../core/html.js";
import { plural } from "../core/format.js";
import {
  awaitingDecision,
  coordinatorByName,
  openMilestonesByDue,
  supervisedStudents,
  usedPlaces,
} from "../core/selectors.js";
import { badge } from "../components/badge.js";
import { button } from "../components/button.js";
import { dateChip } from "../components/date-chip.js";
import { emptyState } from "../components/empty-state.js";
import { icon } from "../components/icon.js";
import { metric } from "../components/metric.js";
import { person } from "../components/person.js";
import { sectionHeading } from "../components/section-heading.js";

export function renderOverview({ state }) {
  const coord = coordinatorByName(state, COORDINATOR_NAME);
  const used = usedPlaces(state, COORDINATOR_NAME);
  const pending = awaitingDecision(state, COORDINATOR_NAME);
  const supervised = supervisedStudents(state, COORDINATOR_NAME);
  const allDue = openMilestonesByDue(
    state,
    supervised.map((item) => item.student),
  );
  const visibleDue = allDue.slice(0, 5);

  const decisions = pending.length
    ? `<div class="records">${pending
        .map(
          (proposal) => `<article class="record">
  <div class="record__main">${person(proposal.student, proposal.title)}</div>
  <div class="record__end">
    ${badge(proposal.status)}
    ${button({ label: "View details", action: "open-inspector", id: `proposal:${proposal.id}`, size: "btn--sm", icon: icon("i-layout-rightbar-open-line", true) })}
  </div>
</article>`,
        )
        .join("")}</div>`
    : emptyState({
        title: "No requests waiting for a decision",
        text:
          supervised.length === 0
            ? "Confirm your office hours and display name in Settings so students can find you."
            : "New student topic requests appear here when submitted.",
        action:
          supervised.length === 0
            ? button({
                label: "Open settings",
                action: "open-inspector",
                id: "settings",
                variant: "btn--primary",
              })
            : "",
      });

  const milestones = visibleDue.length
    ? `<div class="records">${visibleDue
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
        title: "No upcoming student deadlines",
        text: "Add a deadline for a supervised student to track progress.",
      });

  return `<div class="stack">
  <section class="card">
    <div class="metrics">
      ${metric({ label: "Current students", value: used, unit: `of ${coord.quota}` })}
      ${metric({ label: "Requests to review", value: pending.length })}
      ${metric({ label: "Open deadlines", value: allDue.length })}
    </div>
  </section>
  <section class="card">
    ${sectionHeading("Requests awaiting decision", button({ label: "Open My Students", action: "go", id: "students", href: "#students", size: "btn--sm" }))}
    ${decisions}
  </section>
  <section class="card">
    ${sectionHeading("Upcoming student deadlines", `<span class="section__count">${plural(allDue.length, "open deadline")}</span>`)}
    ${milestones}
  </section>
</div>`;
}
