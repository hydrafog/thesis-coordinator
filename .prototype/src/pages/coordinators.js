import { STUDENT_NAME } from "../config/constants.js";
import { esc } from "../core/html.js";
import {
  activeTopicOf,
  freePlaces,
  matchesQuery,
  usedPlaces,
} from "../core/selectors.js";
import { button } from "../components/button.js";
import { emptyState } from "../components/empty-state.js";
import { icon } from "../components/icon.js";
import { person } from "../components/person.js";
import { capacityBar } from "../components/progress.js";
import { sectionHeading } from "../components/section-heading.js";

export function renderCoordinators({ state, ui }) {
  const mine = activeTopicOf(state, STUDENT_NAME);
  const matches = state.coordinators.filter((coordinator) =>
    matchesQuery(ui.query, [coordinator.name, coordinator.research]),
  );
  const entries = matches.length
    ? matches
        .map((coordinator) => {
          const used = usedPlaces(state, coordinator.name);
          const free = freePlaces(state, coordinator.name);
          const isMine = mine?.coordinator === coordinator.name;
          let label = "Propose topic";
          if (isMine) {
            label = "Assigned";
          } else if (free === 0) {
            label = "Full";
          }
          const disabled = Boolean(mine) || free === 0;
          return `<article class="directory__item">
  <div class="directory__top">
    ${person(coordinator.name, coordinator.research, "lg")}
    ${button({ label, action: "propose", id: coordinator.name, variant: disabled ? "" : "btn--primary", disabled })}
  </div>
  <div class="directory__capacity">
    <div class="chapter-row__head">
      <span class="muted">${esc(coordinator.officeHours ?? "")}</span>
      <span class="mono muted">${free} open of ${coordinator.quota} slots</span>
    </div>
    ${capacityBar(used, coordinator.quota)}
  </div>
</article>`;
        })
        .join("")
    : emptyState({
        title: "No coordinators match your search",
        text: "Try a different name or research area.",
      });
  return `<div class="stack">
  <div class="toolbar">
    ${sectionHeading("Supervisors (5–7 slot quota)", `<span class="section__count">${matches.length} shown</span>`)}
    <label class="search-field" for="coordinators-search">
      <span class="sr-only">Search coordinators</span>
      ${icon("i-search-line", true)}
      <input class="input" id="coordinators-search" type="search" data-input="search" value="${esc(ui.query)}" placeholder="Search name or research area" autocomplete="off">
    </label>
  </div>
  <div class="directory">${entries}</div>
</div>`;
}
