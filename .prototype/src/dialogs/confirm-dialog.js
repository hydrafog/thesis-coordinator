import { icon } from "../components/icon.js";
import { openDialog } from "./controls.js";

let pendingConfirm = null;

export function confirmDialogMarkup() {
  return `<dialog class="dialog" id="confirm-dialog" aria-labelledby="confirm-title">
  <div class="dialog__form">
    <div class="dialog__head">
      <h2 class="dialog__title" id="confirm-title">Confirm action</h2>
      <button class="btn btn--ghost btn--icon" type="button" data-action="close-dialog" aria-label="Close">${icon("i-close-line", true)}</button>
    </div>
    <p class="card__lead" id="confirm-message"></p>
    <div class="dialog__actions">
      <button class="btn btn--ghost" type="button" data-action="close-dialog">Cancel</button>
      <button class="btn btn--danger" type="button" id="confirm-submit" data-action="confirm-execute">Confirm</button>
    </div>
  </div>
</dialog>`;
}

export function openConfirmDialog({ title, message, confirmLabel, onConfirm }) {
  const doc = globalThis.document;
  pendingConfirm = onConfirm;
  doc.getElementById("confirm-title").textContent = title;
  doc.getElementById("confirm-message").textContent = message;
  doc.getElementById("confirm-submit").textContent = confirmLabel;
  openDialog("confirm-dialog", "confirm-submit");
}

export function executePendingConfirm() {
  const fn = pendingConfirm;
  pendingConfirm = null;
  if (typeof fn === "function") {
    fn();
  }
}
