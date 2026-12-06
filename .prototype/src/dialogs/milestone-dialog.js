import { LIMITS } from "../config/constants.js";
import { esc } from "../core/html.js";
import { todayIso } from "../core/format.js";
import { icon } from "../components/icon.js";
import { openDialog } from "./controls.js";

export function milestoneDialogMarkup() {
  return `<dialog class="dialog" id="milestone-dialog" aria-labelledby="milestone-title">
  <form class="dialog__form" data-submit="milestone" novalidate>
    <div class="dialog__head">
      <h2 class="dialog__title" id="milestone-title">Add student deadline</h2>
      <button class="btn btn--ghost btn--icon" type="button" data-action="close-dialog" aria-label="Close">${icon("i-close-line", true)}</button>
    </div>
    <div class="dialog__fields">
      <div class="field">
        <label class="field__label" for="milestone-student">Student</label>
        <select class="select" id="milestone-student" name="student" required></select>
      </div>
      <div class="field">
        <label class="field__label" for="milestone-name">Milestone</label>
        <input class="input" id="milestone-name" name="name" list="milestone-presets" required maxlength="${LIMITS.milestoneName}" placeholder="Chapter 1 draft">
        <datalist id="milestone-presets">
          <option value="Chapter 1 draft"></option>
          <option value="Literature review draft"></option>
          <option value="Implementation & evaluation draft"></option>
          <option value="Final thesis draft"></option>
        </datalist>
      </div>
      <div class="field">
        <label class="field__label" for="milestone-date">Due date</label>
        <input class="input" id="milestone-date" name="due" type="date" required>
      </div>
    </div>
    <div class="dialog__actions">
      <button class="btn btn--ghost" type="button" data-action="close-dialog">Cancel</button>
      <button class="btn btn--primary" type="submit">Add deadline</button>
    </div>
  </form>
</dialog>`;
}

export function openMilestoneDialog(studentNames, preselected = "") {
  const doc = globalThis.document;
  const form = doc.querySelector("#milestone-dialog form");
  const select = doc.getElementById("milestone-student");
  form.reset();
  select.innerHTML = studentNames
    .map(
      (name) =>
        `<option value="${esc(name)}"${name === preselected ? " selected" : ""}>${esc(name)}</option>`,
    )
    .join("");
  doc.getElementById("milestone-date").value = todayIso(14);
  openDialog("milestone-dialog", "milestone-name");
}
