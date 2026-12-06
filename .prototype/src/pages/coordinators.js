import { STUDENT_NAME } from "../config/constants.js";
import { esc } from "../core/html.js";
import { plural } from "../core/format.js";
import {
  activeTopicOf,
  freePlaces,
  matchesQuery,
  usedPlaces,
} from "../core/selectors.js";
import { badge } from "../components/badge.js";
import { button } from "../components/button.js";
import { emptyState } from "../components/empty-state.js";
import { icon } from "../components/icon.js";
import { person } from "../components/person.js";

export function renderCoordinators({ state, ui }) {
  const mine = activeTopicOf(state, STUDENT_NAME);
  const all = state.coordinators ?? [];
  const matches = all.filter((coordinator) =>
    matchesQuery(ui.query, [coordinator.name, coordinator.research]),
  );

  const rows = matches
    .map((coordinator) => {
      const used = usedPlaces(state, coordinator.name);
      const free = freePlaces(state, coordinator.name);
      const isMine = mine?.coordinator === coordinator.name;
      let actionCell = "";
      if (isMine) {
        actionCell = badge("approved");
      } else if (free === 0) {
        actionCell = badge("Full");
      } else if (mine) {
        actionCell = `<span class="muted">Active proposal sent</span>`;
      } else {
        actionCell = button({
          label: "Propose topic",
          action: "propose",
          id: coordinator.name,
          variant: "btn--primary",
          size: "btn--sm",
        });
      }
      return `<tr>
  <td>${person(coordinator.name, coordinator.officeHours ?? "", "sm")}</td>
  <td>${esc(coordinator.research)}</td>
  <td class="mono">${free} open (${used} of ${coordinator.quota})</td>
  <td>${actionCell}</td>
</tr>`;
    })
    .join("");

  const body =
    all.length === 0
      ? `<section class="card">${emptyState({
          title: "No advisors listed yet",
          text: "Available thesis advisors will appear here once published.",
        })}</section>`
      : matches.length
        ? `<div class="table-wrap"><table class="table">
  <thead>
    <tr>
      <th scope="col">Advisor</th>
      <th scope="col">Research areas</th>
      <th scope="col">Availability</th>
      <th scope="col">Action</th>
    </tr>
  </thead>
  <tbody>${rows}</tbody>
</table></div>`
        : `<section class="card">${emptyState({
            title: "No matching advisors",
            text: "Try a different name or research topic.",
          })}</section>`;

  return `<div class="stack">
  <div class="toolbar">
    <span class="mono muted">${plural(matches.length, "advisor")}</span>
    <label class="search-field" for="coordinators-search">
      <span class="sr-only">Search advisors</span>
      ${icon("i-search-line", true)}
      <input class="input" id="coordinators-search" type="search" data-input="search" value="${esc(ui.query)}" placeholder="Search name or research area" autocomplete="off">
    </label>
  </div>
  ${body}
</div>`;
}
