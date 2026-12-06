import { LIMITS } from "../config/constants.js";
import { icon } from "../components/icon.js";
import { openDialog } from "./controls.js";

export function reviewDialogMarkup() {
  return `<dialog class="dialog" id="review-dialog" aria-labelledby="review-dialog-title">
  <form class="dialog__form" data-submit="review" novalidate>
    <input type="hidden" name="id">
    <div class="dialog__head">
      <h2 class="dialog__title" id="review-dialog-title">Chapter feedback</h2>
      <button class="btn btn--ghost btn--icon" type="button" data-action="close-dialog" aria-label="Close">${icon("i-close-line", true)}</button>
    </div>
    <div class="dialog__fields">
      <div class="field">
        <span class="field__label">Chapter status</span>
        <div class="choice-group" role="radiogroup" aria-label="Chapter status">
          <label class="choice">
            <input type="radio" id="review-status-needs" name="status" value="needs-work">
            <span class="choice__label">Needs revision</span>
          </label>
          <label class="choice">
            <input type="radio" id="review-status-ok" name="status" value="ok">
            <span class="choice__label">Approved</span>
          </label>
        </div>
      </div>
      <div class="field">
        <label class="field__label" for="review-note">Feedback for student</label>
        <textarea class="textarea" id="review-note" name="comment" required maxlength="${LIMITS.reviewComment}" placeholder="What should the student revise or keep?"></textarea>
      </div>
    </div>
    <div class="dialog__actions">
      <button class="btn btn--ghost" type="button" data-action="close-dialog">Cancel</button>
      <button class="btn btn--primary" type="submit">Save feedback</button>
    </div>
  </form>
</dialog>`;
}

export function openReviewDialog(review) {
  const doc = globalThis.document;
  const form = doc.querySelector("#review-dialog form");
  form.elements.id.value = review.id;
  const target =
    review.status === "ok"
      ? doc.getElementById("review-status-ok")
      : doc.getElementById("review-status-needs");
  if (target) {
    target.checked = true;
  }
  form.elements.comment.value = review.comment;
  openDialog("review-dialog", "review-note");
}
