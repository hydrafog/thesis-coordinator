import {
  BRAND_NAME,
  COORDINATOR_NAME,
  PAGE_TITLES,
  ROLES,
  STUDENT_GROUP,
  STUDENT_NAME,
} from "./config/constants.js";
import { esc } from "./core/html.js";
import { loadStore, getState, saveStore } from "./core/store.js";
import { applyAppearance } from "./core/theme.js";
import { bindEvents } from "./core/events.js";
import {
  correctHash,
  navigateTo,
  pageFromHash,
  resolvePage,
} from "./core/router.js";
import {
  activeTopicOf,
  coordinatorByName,
  supervisedStudents,
  usedPlaces,
} from "./core/selectors.js";
import { isAllowedUpload, safeFileName } from "./core/validation.js";
import {
  accountMarkup,
  navMarkup,
  shellMarkup,
  topbarMarkup,
} from "./components/shell.js";
import { renderInspector } from "./components/inspector.js";
import { button } from "./components/button.js";
import { icon } from "./components/icon.js";
import { showToast } from "./components/toast.js";
import { PAGES } from "./pages/index.js";
import { topicDialogMarkup, openTopicDialog } from "./dialogs/topic-dialog.js";
import {
  milestoneDialogMarkup,
  openMilestoneDialog,
} from "./dialogs/milestone-dialog.js";
import {
  reviewDialogMarkup,
  openReviewDialog,
} from "./dialogs/review-dialog.js";
import { closeDialog, closeDialogs } from "./dialogs/controls.js";
import {
  proposeTopic,
  reviseTopic,
  decideProposal,
} from "./actions/proposals.js";
import {
  addMilestone,
  cancelFileUpload,
  recordFinalUpload,
  recordMilestoneUpload,
  saveReview,
  startFileUpload,
  toggleMilestone,
} from "./actions/workflow.js";
import { openThread, sendMessage } from "./actions/messaging.js";
import { setGrade, closeGrading } from "./actions/grading.js";
import {
  switchRole,
  setThemeMode,
  setZoom,
  saveSettings,
} from "./actions/preferences.js";
import { exportMinutes } from "./actions/export-minutes.js";

const STORAGE_NOTICE = "Changes are kept for this visit only.";
const doc = globalThis.document;
const win = globalThis;
const uploadTimers = new Map();

function slot(name) {
  return doc.querySelector(`[data-slot="${name}"]`);
}

function preferenceOf(state) {
  return state.preferences[state.role];
}

function clearUploadTimers() {
  for (const timer of uploadTimers.values()) {
    win.clearInterval(timer);
  }
  uploadTimers.clear();
}

function pageFallback(page) {
  return `<section class="card error-page"><h2 class="section__label">This page could not be shown</h2><p class="muted-block">Try again. Your saved data is unchanged.</p>${button({ label: "Try again", action: "retry-page", id: page, variant: "btn--primary" })}</section>`;
}

function renderPageMarkup(page, state) {
  try {
    return PAGES[page]({ state, ui: state.ui, collapsed: state.ui.collapsed });
  } catch {
    return pageFallback(page);
  }
}

function headerContext(page, state) {
  const updatesCount = state.updates?.length ?? 0;
  const filesCount = state.files?.length ?? 0;
  if (page === "settings") {
    return {
      subtitle: `<span>Personalize your ${esc(BRAND_NAME)} workspace</span>`,
      triggers: [
        { id: "workspace-summary", label: "Summary", icon: "i-chart-bar-line" },
      ],
      primaryAction: "",
    };
  }
  if (state.role === ROLES.coordinator) {
    const coord = coordinatorByName(state, COORDINATOR_NAME);
    const used = usedPlaces(state, COORDINATOR_NAME);
    const triggers = [
      { id: "updates", label: `Updates (${updatesCount})`, icon: "i-notification-line" },
      { id: "deadlines", label: "Deadlines", icon: "i-calendar-line" },
    ];
    if (page === "schedule") {
      triggers.push({ id: "committees", label: "Committees", icon: "i-users-line" });
    }
    if (page === "gradebook") {
      triggers.push({ id: "grade-candidate", label: "Candidate", icon: "i-user-3-line" });
    }
    const primaryAction =
      page === "review" || page === "overview"
        ? button({
            label: "Add milestone",
            action: "add-milestone",
            variant: "btn--primary",
            icon: icon("i-add-line", true),
          })
        : "";
    return {
      subtitle: `<span>Quota: ${used} of ${coord.quota} places filled</span><span class="mono">5–7 slot policy</span>`,
      triggers,
      primaryAction,
    };
  }
  const firstName = preferenceOf(state).name.split(" ")[0] || "Clara";
  const triggers = [
    { id: "updates", label: `Updates (${updatesCount})`, icon: "i-notification-line" },
    { id: "resources", label: `Files (${filesCount})`, icon: "i-folder-2-line" },
    { id: "coordinator", label: "Coordinator", icon: "i-user-3-line" },
  ];
  const primaryAction = `<label class="btn btn--primary" for="header-file-upload">${icon("i-add-line", true)}<span>Upload draft</span></label><input class="sr-only" id="header-file-upload" type="file" accept=".pdf,.zip" data-change="upload-file">`;
  return {
    subtitle: `<span>Welcome back, ${esc(firstName)}</span><span class="mono">${esc(STUDENT_GROUP)}</span>`,
    triggers,
    primaryAction,
  };
}

function focusKey(element) {
  if (!element || element === doc.body) {
    return null;
  }
  if (element.id) {
    return { id: element.id, action: "", target: "", decision: "" };
  }
  if (element.dataset.action) {
    return {
      id: "",
      action: element.dataset.action,
      target: element.dataset.id ?? "",
      decision: element.dataset.decision ?? "",
    };
  }
  return null;
}

function restoreFocus(key) {
  if (!key) {
    return;
  }
  let target = null;
  if (key.id) {
    target = doc.getElementById(key.id);
  } else {
    target = [...doc.querySelectorAll("[data-action]")].find(
      (element) =>
        element.dataset.action === key.action &&
        (element.dataset.id ?? "") === key.target &&
        (element.dataset.decision ?? "") === key.decision,
    );
  }
  target?.focus({ preventScroll: true });
}

function syncInspector(state) {
  const key = state.ui.inspector;
  const html = renderInspector(key, state);
  const open = Boolean(html);
  const panelEl = slot("inspector");
  const backdropEl = slot("inspector-backdrop");
  const stageEl = slot("stage");
  if (panelEl) {
    panelEl.innerHTML = html;
    panelEl.dataset.open = String(open);
  }
  if (backdropEl) {
    backdropEl.dataset.open = String(open);
  }
  if (stageEl) {
    stageEl.dataset.inspectorOpen = String(open);
  }
  for (const btn of doc.querySelectorAll(".topbar__trigger")) {
    btn.setAttribute("aria-expanded", String(open && btn.dataset.id === key));
  }
}

function renderView() {
  const state = getState();
  const key = focusKey(doc.activeElement);
  slot("view").innerHTML = renderPageMarkup(doc.body.dataset.page, state);
  syncInspector(state);
  restoreFocus(key);
}

function render() {
  const state = getState();
  const requested = pageFromHash(win.location.hash);
  const page = resolvePage(
    requested,
    state.role,
    preferenceOf(state).defaultPage,
  );
  if (page !== requested) {
    correctHash(page);
  }
  doc.body.dataset.page = page;
  const key = focusKey(doc.activeElement);
  const header = headerContext(page, state);
  slot("nav").innerHTML = navMarkup(state.role, page);
  slot("account").innerHTML = accountMarkup({
    name: preferenceOf(state).name,
    role: state.role,
    currentPage: page,
  });
  slot("topbar").innerHTML = topbarMarkup({
    page,
    subtitle: header.subtitle,
    triggers: header.triggers,
    primaryAction: header.primaryAction,
    activeInspector: state.ui.inspector,
  });
  doc.title = `${PAGE_TITLES[page]} — ${BRAND_NAME}`;
  slot("view").innerHTML = renderPageMarkup(page, state);
  syncInspector(state);
  restoreFocus(key);
}

function commit(result, { chrome = true } = {}) {
  if (result.changed) {
    applyAppearance(getState().appearance);
    if (!saveStore().ok) {
      showToast(STORAGE_NOTICE);
    }
    if (chrome) {
      render();
    } else {
      renderView();
    }
  }
  if (result.message) {
    showToast(result.message);
  }
}

function commitUi() {
  saveStore();
  renderView();
}

function setNav(open) {
  doc.body.classList.toggle("nav-open", open);
  doc
    .querySelector('[data-action="toggle-nav"]')
    ?.setAttribute("aria-expanded", String(open));
}

function navigate(page) {
  clearUploadTimers();
  if (!navigateTo(page)) {
    render();
  }
}

function scheduleUploadProgress(fileId) {
  const timer = win.setInterval(() => {
    const state = getState();
    const item = state.files.find((entry) => entry.id === fileId);
    if (!item || item.status !== "uploading") {
      win.clearInterval(timer);
      uploadTimers.delete(fileId);
      return;
    }
    item.progress = Math.min(100, item.progress + 34);
    if (item.progress >= 100) {
      item.status = "ready";
      win.clearInterval(timer);
      uploadTimers.delete(fileId);
      saveStore();
      render();
      showToast(`Uploaded ${item.name}.`);
    } else {
      renderView();
    }
  }, 450);
  uploadTimers.set(fileId, timer);
}

const ACTIONS = Object.freeze({
  go(element, event) {
    event.preventDefault();
    setNav(false);
    navigate(element.dataset.id);
  },
  "toggle-nav"() {
    setNav(!doc.body.classList.contains("nav-open"));
  },
  "close-nav"() {
    setNav(false);
  },
  "open-inspector"(element) {
    const state = getState();
    const next = element.dataset.id;
    state.ui.inspector = state.ui.inspector === next ? null : next;
    saveStore();
    syncInspector(state);
  },
  "close-inspector"() {
    const state = getState();
    if (!state.ui.inspector) {
      return;
    }
    state.ui.inspector = null;
    saveStore();
    syncInspector(state);
  },
  "switch-role"(element) {
    clearUploadTimers();
    closeDialogs();
    setNav(false);
    commit(switchRole(getState(), element.dataset.id));
  },
  filter(element) {
    getState().ui.proposalFilter = element.dataset.id;
    commitUi();
  },
  decide(element) {
    commit(
      decideProposal(getState(), element.dataset.id, element.dataset.decision),
    );
  },
  revise(element) {
    const proposal = getState().proposals.find(
      (item) => item.id === element.dataset.id,
    );
    if (proposal) {
      openTopicDialog({ coordinator: proposal.coordinator, proposal });
    }
  },
  propose(element) {
    if (activeTopicOf(getState(), STUDENT_NAME)) {
      showToast("You already have one active proposal.");
      return;
    }
    openTopicDialog({ coordinator: element.dataset.id });
  },
  "open-chat"(element) {
    openThread(getState(), element.dataset.id);
    commitUi();
    navigate("chat");
  },
  "select-thread"(element) {
    openThread(getState(), element.dataset.id);
    commitUi();
  },
  "toggle-thread-details"() {
    const state = getState();
    state.ui.threadDetails = !state.ui.threadDetails;
    commitUi();
  },
  "add-milestone"() {
    const students = supervisedStudents(getState(), COORDINATOR_NAME).map(
      (proposal) => proposal.student,
    );
    openMilestoneDialog(students);
  },
  "toggle-milestone"(element) {
    commit(toggleMilestone(getState(), element.dataset.id), { chrome: false });
  },
  "cancel-upload"(element) {
    const id = element.dataset.id;
    if (uploadTimers.has(id)) {
      win.clearInterval(uploadTimers.get(id));
      uploadTimers.delete(id);
    }
    commit(cancelFileUpload(getState(), id));
  },
  "download-file"(element) {
    const file = getState().files.find((item) => item.id === element.dataset.id);
    if (file) {
      showToast(`Prepared ${file.name} (${file.size}) for download.`);
    }
  },
  "edit-review"(element) {
    const review = getState().reviews.find(
      (item) => item.id === element.dataset.id,
    );
    if (review) {
      openReviewDialog(review);
    }
  },
  "close-grading"(element) {
    commit(closeGrading(getState(), element.dataset.id));
  },
  "export-minutes"(element) {
    const result = exportMinutes(getState(), element.dataset.id);
    if (result.message) {
      showToast(result.message);
    }
  },
  "close-dialog"(element) {
    closeDialog(element.closest("dialog"));
  },
  "retry-page"() {
    render();
  },
  escape() {
    setNav(false);
    ACTIONS["close-inspector"]();
  },
});

const CHANGES = Object.freeze({
  "grade-student"(element) {
    getState().ui.gradeStudent = element.value;
    commitUi();
  },
  "grade-input"(element) {
    const state = getState();
    commit(
      setGrade(
        state,
        state.ui.gradeStudent,
        Number(element.dataset.index),
        element.value,
      ),
    );
  },
  "upload-file"(element) {
    const file = element.files?.[0];
    if (!file) {
      return;
    }
    const result = startFileUpload(getState(), file);
    element.value = "";
    commit(result);
    if (result.fileId) {
      scheduleUploadProgress(result.fileId);
    }
  },
  "upload-milestone"(element) {
    const file = element.files?.[0];
    commit(recordMilestoneUpload(getState(), element.dataset.id, file));
    element.value = "";
  },
  "upload-final"(element) {
    const file = element.files?.[0];
    commit(recordFinalUpload(getState(), STUDENT_NAME, file));
    element.value = "";
  },
  "chat-attach"(element) {
    const file = element.files?.[0];
    if (!file) {
      return;
    }
    if (!isAllowedUpload(file)) {
      element.value = "";
      showToast("Only PDF and ZIP files up to 50 MB are allowed.");
      return;
    }
    const note = doc.getElementById("chat-file-note");
    if (note) {
      note.textContent = `${safeFileName(file.name)} attached locally.`;
    }
  },
  "theme-mode"(element) {
    commit(setThemeMode(getState(), element.value));
  },
  zoom(element) {
    commit(setZoom(getState(), element.value));
  },
});

const INPUTS = Object.freeze({
  search(element) {
    getState().ui.query = element.value.trim();
    renderView();
  },
});

function validateForm(form) {
  let firstInvalid = null;
  for (const element of form.querySelectorAll("input, select, textarea")) {
    if (element.hasAttribute("required") && !element.value.trim()) {
      element.setAttribute("aria-invalid", "true");
      if (!firstInvalid) {
        firstInvalid = element;
      }
    } else {
      element.removeAttribute("aria-invalid");
    }
  }
  if (firstInvalid) {
    firstInvalid.focus();
    showToast("Please fill in the required fields.");
    return false;
  }
  return true;
}

const SUBMITS = Object.freeze({
  topic(form) {
    if (!validateForm(form)) {
      return;
    }
    const state = getState();
    const values = Object.fromEntries(new FormData(form));
    const result = form.dataset.editId
      ? reviseTopic(state, form.dataset.editId, values)
      : proposeTopic(state, values);
    if (result.changed) {
      closeDialogs();
      form.reset();
    }
    commit(result);
  },
  milestone(form) {
    if (!validateForm(form)) {
      return;
    }
    const result = addMilestone(
      getState(),
      Object.fromEntries(new FormData(form)),
    );
    if (result.changed) {
      closeDialogs();
      form.reset();
    }
    commit(result);
  },
  review(form) {
    if (!validateForm(form)) {
      return;
    }
    const result = saveReview(
      getState(),
      Object.fromEntries(new FormData(form)),
    );
    if (result.changed) {
      closeDialogs();
    }
    commit(result);
  },
  message(form) {
    const file = form.elements.file?.files?.[0];
    const result = sendMessage(getState(), {
      text: form.elements.text.value,
      file,
    });
    if (result.changed) {
      form.reset();
    }
    commit(result, { chrome: false });
  },
  settings(form) {
    commit(
      saveSettings(getState(), {
        displayName: form.elements.displayName.value,
        defaultPage: form.elements.defaultPage.value,
        alerts: form.elements.alerts.checked ? "on" : "",
      }),
    );
  },
});

const KEYS = Object.freeze({
  compose(element, event) {
    if (event.key === "Enter" && !event.shiftKey && !event.isComposing) {
      event.preventDefault();
      element.form?.requestSubmit();
    }
  },
});

const REGISTRY = Object.freeze({
  action: ACTIONS,
  change: CHANGES,
  input: INPUTS,
  submit: SUBMITS,
  keydown: KEYS,
  escape: { escape: () => ACTIONS.escape() },
});

function dispatch(kind, name, element, event) {
  if (element && (kind === "input" || kind === "change")) {
    element.removeAttribute("aria-invalid");
  }
  const handler = REGISTRY[kind]?.[name];
  if (handler) {
    handler(element, event);
  }
}

function boot() {
  const state = loadStore();
  applyAppearance(state.appearance);
  doc.getElementById("app").innerHTML = shellMarkup();
  slot("dialogs").innerHTML =
    `${topicDialogMarkup()}${milestoneDialogMarkup()}${reviewDialogMarkup()}`;
  bindEvents(dispatch);
  win.addEventListener("hashchange", () => {
    getState().ui.query = "";
    render();
    doc.getElementById("page-title")?.focus({ preventScroll: true });
  });
  render();
}

boot();
