import { esc } from "../core/html.js";
import { avatarMarkup } from "./avatar.js";

export function person(name, sub = "", size = "md") {
  const subLine = sub ? `<span class="person__sub">${esc(sub)}</span>` : "";
  return `<div class="person">${avatarMarkup(name, size)}<span class="person__copy"><span class="person__name" title="${esc(name)}">${esc(name)}</span>${subLine}</span></div>`;
}
