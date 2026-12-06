import { esc } from "../core/html.js";

export function brailleBar({ label, value, max = 100, completed = false }) {
  const safeMax = max > 0 ? max : 100;
  const percent = Math.max(0, Math.min(100, Math.round((value / safeMax) * 100)));
  const isComplete = completed || percent >= 100;
  return `<div class="braille-track" role="progressbar" aria-label="${esc(label)}" aria-valuemin="0" aria-valuemax="${esc(safeMax)}" aria-valuenow="${esc(value)}"><span class="braille-fill" data-complete="${isComplete}" style="--progress: ${percent}%"></span></div>`;
}

export function capacityBar(used, max) {
  return brailleBar({
    label: `${used} of ${max} places filled`,
    value: used,
    max,
    completed: max > 0 && used >= max,
  });
}

export function placesMeter(used, max) {
  const marks = Array.from(
    { length: max },
    (_, index) =>
      `<span class="places__mark" data-filled="${index < used}"></span>`,
  ).join("");
  return `<div class="places" role="img" aria-label="${esc(`${used} of ${max} places filled`)}">${marks}</div>`;
}
