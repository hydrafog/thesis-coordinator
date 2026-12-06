import { STUDENT_NAME } from "../config/constants.js";
import { esc } from "../core/html.js";
import { formatLongDate, formatShortDate } from "../core/format.js";
import { activeTopicOf, documentsOf, milestonesOf } from "../core/selectors.js";
import { badge } from "../components/badge.js";
import { button } from "../components/button.js";
import { emptyState } from "../components/empty-state.js";
import { icon } from "../components/icon.js";
import { brailleBar } from "../components/progress.js";
import { sectionHeading } from "../components/section-heading.js";

function resourceRow(file) {
  const uploading = file.status === "uploading";
  const controls = uploading
    ? button({
        label: "Cancel",
        action: "cancel-upload",
        id: file.id,
        size: "btn--sm",
        icon: icon("i-close-line", true),
      })
    : button({
        label: "Download",
        action: "download-file",
        id: file.id,
        size: "btn--sm",
        icon: icon("i-download-2-line", true),
      });
  const bar = uploading
    ? brailleBar({
        label: `Uploading ${file.name}`,
        value: file.progress,
        max: 100,
      })
    : "";
  return `<div class="resource-row">
  <div class="resource-row__top">
    <div class="resource-row__info">
      ${icon("i-document-2-line", true)}
      <span class="resource-row__name" title="${esc(file.name)}">${esc(file.name)}</span>
    </div>
    <div class="resource-row__meta">
      <span class="mono muted">${esc(file.version)} · ${esc(file.size)} · ${esc(file.date)}</span>
      ${controls}
    </div>
  </div>
  ${bar}
</div>`;
}

export function renderMyThesis({ state }) {
  const topic = activeTopicOf(state, STUDENT_NAME);
  if (!topic) {
    return `<section class="card">${emptyState({
      title: "No proposal yet",
      text: "Find a coordinator and submit a topic proposal to begin supervision.",
      action: button({
        label: "Browse coordinators",
        action: "go",
        id: "coordinators",
        variant: "btn--primary",
      }),
    })}</section>`;
  }
  const milestones = milestonesOf(state, STUDENT_NAME);
  const docs = documentsOf(state, STUDENT_NAME);
  const done = milestones.filter((item) => item.done).length;
  const revise =
    topic.status === "changes-requested"
      ? button({
          label: "Revise proposal",
          action: "revise",
          id: topic.id,
          variant: "btn--primary",
        })
      : "";
  const branches = milestones
    .map(
      (item) => `<li class="tree-branch">
  <button class="tree-check" type="button" data-action="toggle-milestone" data-id="${esc(item.id)}" aria-pressed="${item.done}">
    <span class="tree-check__left">
      <span class="tree-check__box" aria-hidden="true">${item.done ? icon("i-checkbox-fill", true) : ""}</span>
      <span class="tree-check__label">${esc(item.name)}</span>
    </span>
    <span class="mono muted">Due ${esc(formatShortDate(item.due))}</span>
  </button>
</li>`,
    )
    .join("");
  const files = (state.files ?? []).map(resourceRow).join("");
  const dossierItems = [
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
  const dossierRows = dossierItems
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
  return `<div class="stack">
  <section class="card">
    <div class="split">${sectionHeading("Approved topic", badge(topic.status))}</div>
    <h2 class="card__title">${esc(topic.title)}</h2>
    <dl class="kv">
      <div class="kv__row"><dt class="kv__key">Description</dt><dd class="kv__value">${esc(topic.description)}</dd></div>
      <div class="kv__row"><dt class="kv__key">Objectives</dt><dd class="kv__value">${esc(topic.objectives)}</dd></div>
      <div class="kv__row"><dt class="kv__key">Technologies</dt><dd class="kv__value mono">${esc(topic.technologies)}</dd></div>
      <div class="kv__row"><dt class="kv__key">Last updated</dt><dd class="kv__value mono">${esc(formatLongDate(topic.updated))}</dd></div>
    </dl>
    ${revise ? `<div class="cluster">${revise}</div>` : ""}
  </section>
  <section class="card">
    ${sectionHeading("Supervision milestones", `<span class="section__count">${done} of ${milestones.length} complete</span>`)}
    ${brailleBar({ label: "Supervision checklist progress", value: done, max: milestones.length || 1 })}
    <ul class="tree-list">${branches}</ul>
  </section>
  <section class="card">
    ${sectionHeading("Resources & versioned drafts", `<label class="btn btn--primary btn--sm" for="thesis-file-upload">${icon("i-upload-line", true)}<span>Upload PDF / ZIP</span></label><input class="sr-only" id="thesis-file-upload" type="file" accept=".pdf,.zip" data-change="upload-file">`)}
    <p class="muted-block">Accepted formats: PDF or ZIP up to 50 MB.</p>
    <div class="resource-list">${files}</div>
  </section>
  <section class="card">
    ${sectionHeading("Defense dossier (4 mandatory items)", `<label class="btn btn--sm" for="final-file">${icon("i-upload-line", true)}<span>Record final PDF</span></label><input class="sr-only" id="final-file" type="file" accept=".pdf" data-change="upload-final">`)}
    <div class="chapter-list">${dossierRows}</div>
  </section>
</div>`;
}
