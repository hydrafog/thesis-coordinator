import {
  COORDINATOR_NAME,
  LIMITS,
  OPEN_PROPOSAL_STATUSES,
  ROLES,
  STUDENT_GROUP,
  STUDENT_NAME,
  TEXT_SIZE_PRESETS,
  THEME_MODES,
  UPLOAD_POLICY_LABEL,
  ZOOM_PRESETS,
} from "../config/constants.js";
import { esc } from "../core/html.js";
import {
  averageGrade,
  formatLongDate,
  formatShortDate,
  plural,
} from "../core/format.js";
import {
  activeTopicOf,
  alertsForRole,
  coordinatorByName,
  filesOf,
  gradeRecord,
  milestonesOf,
  openMilestonesByDue,
  reviewsOf,
  supervisedStudents,
  usedPlaces,
} from "../core/selectors.js";
import { badge } from "./badge.js";
import { button } from "./button.js";
import { emptyState } from "./empty-state.js";
import { fileIcon, icon } from "./icon.js";
import { metric } from "./metric.js";
import { person } from "./person.js";
import { brailleBar } from "./progress.js";

function inspectorChrome({ title, subtitle, body }) {
  return `<div class="inspector__head">
  <div class="inspector__titles">
    <span class="inspector__subtitle">${esc(subtitle)}</span>
    <h2 class="inspector__title">${esc(title)}</h2>
  </div>
  ${button({ label: "Close", action: "close-inspector", variant: "btn--ghost", size: "btn--icon", iconOnly: true, icon: icon("i-close-line", true) })}
</div>
<div class="inspector__body">${body}</div>`;
}

function fileItemRow(file) {
  const uploading = file.status === "uploading";
  const actionBtn = uploading
    ? button({
        label: "Cancel",
        action: "cancel-upload",
        id: file.id,
        variant: "btn--ghost",
        size: "btn--sm",
        icon: icon("i-close-line", true),
      })
    : button({
        label: "Download",
        action: "download-file",
        id: file.id,
        variant: "btn--ghost",
        size: "btn--sm",
        icon: icon("i-download-2-line", true),
      });
  const bar = uploading
    ? brailleBar({ label: `Uploading ${file.name}`, value: file.progress, max: 100 })
    : "";
  return `<div class="resource-row">
  <div class="resource-row__top">
    <div class="resource-row__info">
      ${fileIcon(file.name)}
      <span class="resource-row__name" title="${esc(file.name)}">${esc(file.name)}</span>
    </div>
    ${actionBtn}
  </div>
  <div class="meta-pills">
    <span class="meta-pill">${esc(file.version)}</span>
    <span class="meta-pill">${esc(file.size)}</span>
    <span class="meta-pill">${esc(file.date)}</span>
  </div>
  ${bar}
</div>`;
}

function updatesPanel(state) {
  const items = alertsForRole(state);
  const body = items.length
    ? `<div class="updates-list">${items
        .map(
          (item) => `<article class="update-row">
  <span class="update-row__badge" aria-hidden="true">${icon(item.icon, true)}</span>
  <div class="update-row__body">
    <div class="split"><span class="update-row__title">${esc(item.title)}</span><span class="mono muted">${esc(item.time)}</span></div>
    <p class="update-row__text">${esc(item.text)}</p>
  </div>
</article>`,
        )
        .join("")}</div>`
    : emptyState({
        title: "No alerts right now",
        text: "New messages, feedback, and proposal updates appear here.",
      });
  return {
    title: "Alerts",
    subtitle: plural(items.length, "recent item"),
    body,
  };
}

function resourcesPanel(state) {
  const studentName =
    state.role === ROLES.student ? STUDENT_NAME : state.ui.activeThread;
  const files = filesOf(state, studentName);
  const rows = files.length
    ? `<div class="resource-list">${files.map(fileItemRow).join("")}</div>`
    : emptyState({
        title: "No files uploaded yet",
        text: `Upload a file (${UPLOAD_POLICY_LABEL}) to share it with your advisor.`,
      });
  const uploadControl =
    state.role === ROLES.student
      ? `<label class="btn btn--primary btn--block file-picker" for="inspector-file-upload">${icon("i-upload-line", true)}<span>Upload draft</span><input class="sr-only" id="inspector-file-upload" type="file" accept=".pdf,.zip" data-change="upload-file"></label>`
      : "";
  return {
    title: "Uploaded files",
    subtitle: `${plural(files.length, "file")}, ${UPLOAD_POLICY_LABEL}`,
    body: `${rows}${uploadControl}`,
  };
}

function advisorPanel(state) {
  const topic = activeTopicOf(state, STUDENT_NAME);
  if (!topic) {
    return {
      title: "Advisor",
      subtitle: "Not assigned yet",
      body: emptyState({
        title: "No advisor selected",
        text: "Browse available advisors and send a topic proposal to get started.",
        action: button({
          label: "Find an advisor",
          action: "go",
          id: "coordinators",
          href: "#coordinators",
          variant: "btn--primary",
        }),
      }),
    };
  }
  const coord = coordinatorByName(state, topic.coordinator);
  if (!coord) {
    return null;
  }
  const used = usedPlaces(state, coord.name);
  return {
    title: coord.name,
    subtitle: "Thesis advisor",
    body: `${person(coord.name, coord.research, "lg")}
<div class="kv">
  <div class="kv__row"><span class="kv__key">Office hours</span><span class="kv__value mono">${esc(coord.officeHours ?? "By appointment")}</span></div>
  <div class="kv__row"><span class="kv__key">Current load</span><span class="kv__value mono">${used} of ${coord.quota} students</span></div>
</div>
<div class="cluster">
  ${topic.status === "approved" ? button({ label: "Open messages", action: "go", id: "chat", href: "#chat", variant: "btn--primary", icon: icon("i-chat-1-line", true) }) : ""}
  ${button({ label: "Browse advisors", action: "go", id: "coordinators", href: "#coordinators" })}
</div>`,
  };
}

function topicDetailsPanel(state) {
  const topic = activeTopicOf(state, STUDENT_NAME);
  if (!topic) {
    return {
      title: "Topic details",
      subtitle: "No active proposal",
      body: emptyState({
        title: "No topic submitted",
        text: "Choose an advisor and submit a topic proposal to see your thesis details here.",
      }),
    };
  }
  return {
    title: topic.title,
    subtitle: `${STUDENT_GROUP}, updated ${formatShortDate(topic.updated)}`,
    body: `<div class="split">${badge(topic.status)}<span class="mono muted">${esc(topic.coordinator)}</span></div>
<div class="kv">
  <div class="kv__row"><span class="kv__key">Description</span><p class="kv__value kv__value--prose">${esc(topic.description)}</p></div>
  <div class="kv__row"><span class="kv__key">Objectives</span><p class="kv__value kv__value--prose">${esc(topic.objectives)}</p></div>
  ${topic.technologies ? `<div class="kv__row"><span class="kv__key">Tools or methods</span><span class="kv__value mono">${esc(topic.technologies)}</span></div>` : ""}
</div>
${topic.status === "changes-requested" ? button({ label: "Revise proposal", action: "revise", id: topic.id, variant: "btn--primary" }) : ""}`,
  };
}

function studentDetailPanel(state, proposal, { filesFirst = false } = {}) {
  if (!proposal) {
    return {
      title: "Thesis details",
      subtitle: "No active thesis",
      body: emptyState({
        title: "No thesis recorded",
        text: "Thesis details, files, milestones, and feedback appear here once a topic is submitted.",
      }),
    };
  }
  const isAdvisor = state.role === ROLES.coordinator;
  const milestones = milestonesOf(state, proposal.student);
  const done = milestones.filter((item) => item.done).length;
  const files = filesOf(state, proposal.student);
  const reviews = reviewsOf(state, proposal.student);
  const isOpen = OPEN_PROPOSAL_STATUSES.includes(proposal.status);
  const askingEdits = state.ui.askEditsId === proposal.id;

  const topicSection = `<div class="section">
  <div class="split">${badge(proposal.status)}<span class="mono muted">Updated ${esc(formatShortDate(proposal.updated))}</span></div>
  <div class="kv">
    <div class="kv__row"><span class="kv__key">Description</span><p class="kv__value kv__value--prose">${esc(proposal.description)}</p></div>
    <div class="kv__row"><span class="kv__key">Objectives</span><p class="kv__value kv__value--prose">${esc(proposal.objectives)}</p></div>
    ${proposal.technologies ? `<div class="kv__row"><span class="kv__key">Tools or methods</span><span class="kv__value mono">${esc(proposal.technologies)}</span></div>` : ""}
  </div>
</div>`;

  const actionsSection = isAdvisor
    ? isOpen
      ? `<div class="section">
  <div class="cluster">
    ${button({ label: "Approve", action: "decide", id: proposal.id, variant: "btn--primary", icon: icon("i-check-line", true), attrs: 'data-decision="approved"' })}
    ${button({ label: "Ask for edits", action: "start-ask-edits", id: proposal.id })}
    ${button({ label: "Reject", action: "confirm-reject", id: proposal.id, variant: "btn--danger" })}
  </div>
  ${
    askingEdits
      ? `<form class="form-grid" data-submit="ask-edits" data-id="${esc(proposal.id)}" novalidate>
    <div class="field">
      <label class="field__label" for="edit-request-note">What should the student revise?</label>
      <textarea class="textarea" id="edit-request-note" name="editNote" required maxlength="${LIMITS.reviewComment}" placeholder="Explain what needs to change before approval."></textarea>
    </div>
    <div class="cluster">
      <button class="btn btn--primary" type="submit">Send revision request</button>
      <button class="btn btn--ghost" type="button" data-action="cancel-ask-edits">Cancel</button>
    </div>
  </form>`
      : ""
  }
</div>`
      : `<div class="cluster">
  ${filesFirst ? "" : button({ label: "Message student", action: "open-chat", id: proposal.student, variant: "btn--primary", icon: icon("i-chat-1-line", true) })}
  ${button({ label: "Add deadline", action: "add-milestone", id: proposal.student, variant: filesFirst ? "btn--primary" : "", icon: icon("i-add-line", true) })}
</div>`
    : "";

  const filesSection = `<div class="section">
  <h3 class="section__label">Uploaded drafts</h3>
  ${files.length ? `<div class="resource-list">${files.map(fileItemRow).join("")}</div>` : `<p class="muted-block">No drafts uploaded yet.</p>`}
</div>`;

  const milestonesSection =
    proposal.status === "approved"
      ? `<div class="section">
  <div class="split"><h3 class="section__label">Milestones</h3><span class="mono muted">${done} of ${milestones.length}</span></div>
  ${milestones.length ? brailleBar({ label: "Student milestones", value: done, max: milestones.length }) : ""}
  ${
    milestones.length
      ? `<ul class="tree-list">${milestones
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
          .join("")}</ul>`
      : `<p class="muted-block">No deadlines assigned yet.</p>`
  }
</div>`
      : "";

  const feedbackSection =
    proposal.status === "approved"
      ? `<div class="section">
  <h3 class="section__label">Chapter feedback</h3>
  ${
    reviews.length
      ? `<div class="records">${reviews
          .map(
            (review) => `<article class="review">
  <div class="review__head">
    <strong>${esc(review.chapter)}</strong>
    ${badge(review.status)}
  </div>
  <p class="review__comment">${esc(review.comment)}</p>
  ${isAdvisor ? `<div>${button({ label: "Edit feedback", action: "edit-review", id: review.id, size: "btn--sm" })}</div>` : ""}
</article>`,
          )
          .join("")}</div>`
      : `<p class="muted-block">No chapter feedback written yet.</p>`
  }
</div>`
      : "";

  const ordered = filesFirst
    ? [filesSection, topicSection, milestonesSection, feedbackSection, actionsSection]
    : [topicSection, actionsSection, milestonesSection, filesSection, feedbackSection];

  return {
    title: proposal.title,
    subtitle: `${proposal.student}${proposal.group ? `, Group ${proposal.group}` : ""}`,
    body: ordered.filter(Boolean).join(""),
  };
}

function threadDetailsPanel(state) {
  const isAdvisor = state.role === ROLES.coordinator;
  const studentName = isAdvisor ? state.ui.activeThread : STUDENT_NAME;
  const topic = activeTopicOf(state, studentName);
  return studentDetailPanel(state, topic, { filesFirst: true });
}

function proposalPanel(state, proposalId) {
  const proposal = state.proposals.find((item) => item.id === proposalId);
  return proposal ? studentDetailPanel(state, proposal, { filesFirst: false }) : null;
}

function deadlinesPanel(state) {
  const students =
    state.role === ROLES.coordinator
      ? supervisedStudents(state, COORDINATOR_NAME).map((item) => item.student)
      : [STUDENT_NAME];
  const due = openMilestonesByDue(state, students);
  const rows = due.length
    ? `<div class="records">${due
        .map(
          (item) => `<div class="record">
  <div class="record__main">
    <span class="person__name">${esc(item.name)}</span>
    <span class="person__sub">${esc(item.student)}</span>
  </div>
  <span class="mono muted">${esc(formatShortDate(item.due))}</span>
</div>`,
        )
        .join("")}</div>`
    : emptyState({
        title: "No upcoming deadlines",
        text: "All assigned milestones are complete.",
      });
  return {
    title: "Upcoming deadlines",
    subtitle: plural(due.length, "open deadline"),
    body: rows,
  };
}

function committeesPanel(state) {
  const committees = [...new Set(state.slots.map((slot) => slot.committee))];
  const rows = committees.length
    ? `<div class="records">${committees
        .map((name) => {
          const items = state.slots.filter((slot) => slot.committee === name);
          return `<div class="record">
  <div class="record__main">
    <span class="person__name">${esc(name)}</span>
    <span class="person__sub">Room ${esc(items[0]?.room ?? "none")}, 20 min per student</span>
  </div>
  <span class="mono muted">${plural(items.length, "slot")}</span>
</div>`;
        })
        .join("")}</div>`
    : emptyState({
        title: "No committees scheduled",
        text: "Defense committees appear once slots are published.",
      });
  return {
    title: "Defense committees",
    subtitle: plural(state.slots.length, "scheduled slot"),
    body: rows,
  };
}

function gradeCandidatePanel(state) {
  const student = state.ui.gradeStudent;
  const record = gradeRecord(state, student);
  const topic = state.proposals.find((item) => item.student === student);
  const slot = state.slots.find((item) => item.student === student);
  return {
    title: student,
    subtitle: record.closed ? "Finalized grade" : "Grading in progress",
    body: `${metric({ label: "Committee average", value: averageGrade(record.values), unit: "out of 10" })}
<div class="kv">
  <div class="kv__row"><span class="kv__key">Thesis topic</span><span class="kv__value">${esc(topic?.title ?? "No topic recorded")}</span></div>
  <div class="kv__row"><span class="kv__key">Advisor</span><span class="kv__value">${esc(topic?.coordinator ?? "—")}</span></div>
  <div class="kv__row"><span class="kv__key">Defense slot</span><span class="kv__value mono">${slot ? `${esc(formatShortDate(slot.day))}, ${esc(slot.time)}, Room ${esc(slot.room)}` : "Not scheduled"}</span></div>
</div>`,
  };
}

function settingsPanel(state) {
  const preference = state.preferences[state.role];
  const { themeMode, textSize = "100", zoom } = state.appearance;
  const themeChoices = THEME_MODES.map(
    (mode) =>
      `<label class="choice"><input type="radio" name="themeMode" value="${mode}" data-change="theme-mode"${themeMode === mode ? " checked" : ""}><span class="choice__label">${mode === "light" ? "Light" : "Dark"}</span></label>`,
  ).join("");
  const textSizeChoices = TEXT_SIZE_PRESETS.map(
    (size) =>
      `<label class="choice"><input type="radio" name="textSize" value="${size}" data-change="text-size"${textSize === size ? " checked" : ""}><span class="choice__label">${size}%</span></label>`,
  ).join("");
  const zoomChoices = ZOOM_PRESETS.map(
    (size) =>
      `<label class="choice"><input type="radio" name="zoom" value="${size}" data-change="zoom"${zoom === size ? " checked" : ""}><span class="choice__label">${size}%</span></label>`,
  ).join("");
  const roleOptions = [
    { key: ROLES.student, label: "Student" },
    { key: ROLES.coordinator, label: "Advisor" },
  ]
    .map(
      (item) =>
        `<button class="btn btn--sm${state.role === item.key ? " btn--tonal" : ""}" type="button" data-action="switch-role" data-id="${item.key}" aria-pressed="${state.role === item.key}">${item.label}</button>`,
    )
    .join("");
  return {
    title: "Settings",
    subtitle: "Saved automatically on this device",
    body: `<div class="form-grid">
  <div class="field">
    <label class="field__label" for="settings-display-name">Display name</label>
    <input class="input" id="settings-display-name" name="displayName" maxlength="${LIMITS.displayName}" value="${esc(preference.name)}" data-change="display-name">
  </div>
  <div class="field">
    <span class="field__label">Light or dark screen</span>
    <div class="choice-group" role="radiogroup" aria-label="Light or dark screen">${themeChoices}</div>
  </div>
  <div class="field">
    <span class="field__label">Text size</span>
    <div class="choice-group" role="radiogroup" aria-label="Text size">${textSizeChoices}</div>
  </div>
  <div class="field">
    <span class="field__label">Page zoom</span>
    <div class="choice-group" role="radiogroup" aria-label="Page zoom">${zoomChoices}</div>
  </div>
  <div class="field">
    <span class="field__label">Prototype preview role</span>
    <div class="cluster">${roleOptions}</div>
  </div>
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
    data = advisorPanel(state);
  } else if (key === "topic") {
    data = topicDetailsPanel(state);
  } else if (key === "thread-details") {
    data = threadDetailsPanel(state);
  } else if (key === "deadlines") {
    data = deadlinesPanel(state);
  } else if (key === "committees") {
    data = committeesPanel(state);
  } else if (key === "grade-candidate") {
    data = gradeCandidatePanel(state);
  } else if (key === "settings") {
    data = settingsPanel(state);
  } else if (key.startsWith("proposal:")) {
    data = proposalPanel(state, key.slice("proposal:".length));
  }
  return data ? inspectorChrome(data) : "";
}
