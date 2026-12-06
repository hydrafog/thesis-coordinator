import {
  COORDINATOR_NAME,
  ROLES,
  STUDENT_NAME,
} from "../config/constants.js";
import { esc } from "../core/html.js";
import { averageGrade, formatLongDate, formatShortDate } from "../core/format.js";
import {
  activeTopicOf,
  coordinatorByName,
  gradeRecord,
  milestonesOf,
  openMilestonesByDue,
  supervisedStudents,
  usedPlaces,
} from "../core/selectors.js";
import { badge } from "./badge.js";
import { button } from "./button.js";
import { icon } from "./icon.js";
import { person } from "./person.js";
import { brailleBar } from "./progress.js";

function inspectorChrome({ title, subtitle, body }) {
  return `<div class="inspector__head">
  <div class="inspector__titles">
    <span class="inspector__subtitle">${esc(subtitle)}</span>
    <h2 class="inspector__title">${esc(title)}</h2>
  </div>
  ${button({ label: "Close panel", action: "close-inspector", variant: "btn--ghost", size: "btn--icon", iconOnly: true, icon: icon("i-close-line", true) })}
</div>
<div class="inspector__body">${body}</div>`;
}

function updatesPanel(state) {
  const items = (state.updates ?? [])
    .map(
      (item) => `<article class="update-row">
  <span class="update-row__badge" aria-hidden="true">${icon(item.icon, true)}</span>
  <div class="update-row__body">
    <div class="split"><span class="update-row__title">${esc(item.title)}</span><span class="mono muted">${esc(item.time)}</span></div>
    <p class="update-row__text">${esc(item.text)}</p>
  </div>
</article>`,
    )
    .join("");
  return {
    title: "Needs your attention",
    subtitle: `${state.updates.length} recent items`,
    body: `<div class="updates-list">${items}</div>`,
  };
}

function resourcesPanel(state) {
  const rows = (state.files ?? [])
    .map(
      (file) => `<div class="resource-row">
  <div class="resource-row__top">
    <div class="resource-row__info">
      ${icon("i-document-2-line", true)}
      <span class="resource-row__name" title="${esc(file.name)}">${esc(file.name)}</span>
    </div>
    <span class="mono muted">${esc(file.size)}</span>
  </div>
  <div class="split">
    <span class="mono muted">${esc(file.version)} · ${esc(file.date)}</span>
    ${button({ label: "Download", action: "download-file", id: file.id, variant: "btn--ghost", size: "btn--sm", icon: icon("i-download-2-line", true) })}
  </div>
</div>`,
    )
    .join("");
  return {
    title: "Files & drafts",
    subtitle: "PDF or ZIP up to 50 MB",
    body: `<div class="resource-list">${rows}</div>
<label class="btn btn--primary btn--block" for="inspector-file-upload">${icon("i-upload-line", true)}<span>Upload PDF or ZIP</span></label>
<input class="sr-only" id="inspector-file-upload" type="file" accept=".pdf,.zip" data-change="upload-file">`,
  };
}

function coordinatorPanel(state) {
  const topic = activeTopicOf(state, STUDENT_NAME);
  const coord =
    coordinatorByName(state, topic?.coordinator ?? COORDINATOR_NAME) ??
    state.coordinators[0];
  const used = usedPlaces(state, coord.name);
  return {
    title: coord.name,
    subtitle: "Assigned coordinator",
    body: `<div class="resource-row">${person(coord.name, coord.research, "lg")}</div>
<div class="kv">
  <div class="kv__row"><span class="kv__key">Office hours</span><span class="kv__value mono">${esc(coord.officeHours ?? "Thu 14:00–16:00 CET")}</span></div>
  <div class="kv__row"><span class="kv__key">Supervision quota</span><span class="kv__value mono">${used} of ${coord.quota} slots filled</span></div>
</div>
${brailleBar({ label: "Coordinator supervision quota", value: used, max: coord.quota })}
${button({ label: "Open private messages", action: "go", id: "chat", variant: "btn--primary btn--block", icon: icon("i-chat-1-line", true) })}`,
  };
}

function proposalPanel(state, proposalId) {
  const proposal = state.proposals.find((item) => item.id === proposalId);
  if (!proposal) {
    return null;
  }
  const milestones = milestonesOf(state, proposal.student);
  const done = milestones.filter((item) => item.done).length;
  const actions =
    proposal.status === "submitted" || proposal.status === "changes-requested"
      ? `<div class="cluster">
  ${button({ label: "Approve", action: "decide", id: proposal.id, variant: "btn--primary", icon: icon("i-check-line", true), attrs: 'data-decision="approved"' })}
  ${button({ label: "Ask for edits", action: "decide", id: proposal.id, attrs: 'data-decision="changes-requested"' })}
  ${button({ label: "Reject", action: "decide", id: proposal.id, variant: "btn--ghost", attrs: 'data-decision="rejected"' })}
</div>`
      : `<div class="cluster">
  ${button({ label: "Open messages", action: "open-chat", id: proposal.student, variant: "btn--primary", icon: icon("i-chat-1-line", true) })}
  ${button({ label: "Open review", action: "go", id: "review" })}
</div>`;
  return {
    title: proposal.title,
    subtitle: `${proposal.student}${proposal.group ? ` · ${proposal.group}` : ""}`,
    body: `<div class="split">${badge(proposal.status)}<span class="mono muted">Updated ${esc(formatShortDate(proposal.updated))}</span></div>
<div class="kv">
  <div class="kv__row"><span class="kv__key">Description</span><span class="kv__value">${esc(proposal.description)}</span></div>
  <div class="kv__row"><span class="kv__key">Objectives</span><span class="kv__value">${esc(proposal.objectives)}</span></div>
  <div class="kv__row"><span class="kv__key">Technologies</span><span class="kv__value mono">${esc(proposal.technologies)}</span></div>
</div>
${milestones.length ? `<div class="chapter-row"><div class="chapter-row__head"><span class="chapter-row__title">Milestones</span><span class="mono muted">${done} of ${milestones.length}</span></div>${brailleBar({ label: "Student milestones", value: done, max: milestones.length })}</div>` : ""}
${actions}`,
  };
}

function deadlinesPanel(state) {
  const students =
    state.role === ROLES.coordinator
      ? supervisedStudents(state, COORDINATOR_NAME).map((item) => item.student)
      : [STUDENT_NAME];
  const due = openMilestonesByDue(state, students);
  const rows = due.length
    ? due
        .map(
          (item) => `<div class="resource-row">
  <div class="split"><span class="person__name">${esc(item.name)}</span><span class="mono muted">${esc(formatShortDate(item.due))}</span></div>
  <span class="muted">${esc(item.student)}</span>
</div>`,
        )
        .join("")
    : `<p class="muted-block">No open deadlines remaining.</p>`;
  return {
    title: "Upcoming deadlines",
    subtitle: `${due.length} open milestones`,
    body: `<div class="resource-list">${rows}</div>`,
  };
}

function committeesPanel(state) {
  const committees = [...new Set(state.slots.map((slot) => slot.committee))];
  const rows = committees
    .map((name) => {
      const items = state.slots.filter((slot) => slot.committee === name);
      return `<div class="resource-row">
  <div class="split"><span class="person__name">${esc(name)}</span><span class="mono muted">${items.length} slots</span></div>
  <span class="mono muted">Room ${esc(items[0]?.room ?? "—")} · 20 min per student</span>
</div>`;
    })
    .join("");
  return {
    title: "Defense committees",
    subtitle: `${state.slots.length} published 20-minute slots`,
    body: `<div class="resource-list">${rows}</div>`,
  };
}

function gradeCandidatePanel(state) {
  const student = state.ui.gradeStudent;
  const record = gradeRecord(state, student);
  const topic = state.proposals.find((item) => item.student === student);
  const slot = state.slots.find((item) => item.student === student);
  return {
    title: student,
    subtitle: record.closed ? "Finalized grade" : "Active evaluation",
    body: `<div class="metric"><span class="metric__label">Committee average</span><span class="grades__result">${esc(averageGrade(record.values))}</span></div>
<div class="kv">
  <div class="kv__row"><span class="kv__key">Thesis topic</span><span class="kv__value">${esc(topic?.title ?? "No topic recorded")}</span></div>
  <div class="kv__row"><span class="kv__key">Supervisor</span><span class="kv__value">${esc(topic?.coordinator ?? "—")}</span></div>
  <div class="kv__row"><span class="kv__key">Defense slot</span><span class="kv__value mono">${slot ? `${esc(formatShortDate(slot.day))}, ${esc(slot.time)}, Room ${esc(slot.room)}` : "Not scheduled"}</span></div>
</div>`,
  };
}

function workspaceSummaryPanel(state) {
  const { themeMode, zoom } = state.appearance;
  return {
    title: "Workspace summary",
    subtitle: "Stored locally in this browser",
    body: `<div class="kv">
  <div class="kv__row"><span class="kv__key">Active role</span><span class="kv__value">${state.role === ROLES.coordinator ? "Coordinator" : "Student"}</span></div>
  <div class="kv__row"><span class="kv__key">Appearance</span><span class="kv__value">${themeMode === "dark" ? "Dark" : "Light"}</span></div>
  <div class="kv__row"><span class="kv__key">Accent</span><span class="kv__value">Steel blue (#3569A8)</span></div>
  <div class="kv__row"><span class="kv__key">Scale</span><span class="kv__value mono">${esc(zoom)}%</span></div>
  <div class="kv__row"><span class="kv__key">Updated</span><span class="kv__value mono">${esc(formatLongDate("2026-12-06"))}</span></div>
</div>`,
  };
}

export function renderInspector(key, state) {
  if (!key) {
    return "";
  }
  let data = null;
  if (key === "updates") {
    data = updatesPanel(state);
  } else if (key === "resources") {
    data = resourcesPanel(state);
  } else if (key === "coordinator") {
    data = coordinatorPanel(state);
  } else if (key === "deadlines") {
    data = deadlinesPanel(state);
  } else if (key === "committees") {
    data = committeesPanel(state);
  } else if (key === "grade-candidate") {
    data = gradeCandidatePanel(state);
  } else if (key === "workspace-summary") {
    data = workspaceSummaryPanel(state);
  } else if (key.startsWith("proposal:")) {
    data = proposalPanel(state, key.slice("proposal:".length));
  }
  return data ? inspectorChrome(data) : "";
}
