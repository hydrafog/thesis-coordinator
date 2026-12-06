import { esc } from "../core/html.js";
import { NAVIGATION } from "../config/navigation.js";
import {
  BRAND_NAME,
  PAGE_TITLES,
  ROLES,
  STUDENT_GROUP,
} from "../config/constants.js";
import { avatarMarkup } from "./avatar.js";
import { icon } from "./icon.js";
import { button } from "./button.js";

function brandMark() {
  return `<svg class="brand-mark" aria-hidden="true" focusable="false"><use href="#i-thesara-mark"></use></svg>`;
}

export function shellMarkup() {
  return `<a class="skip-link" href="#main">Skip to main content</a>
<div class="mobile-bar">
  ${button({ label: "Open navigation", action: "toggle-nav", variant: "btn--ghost", size: "btn--icon", iconOnly: true, icon: icon("i-menu-line", true), attrs: 'aria-controls="app-sidebar" aria-expanded="false"' })}
  <span class="mobile-bar__brand">${brandMark()}<span>${esc(BRAND_NAME)}</span></span>
  ${button({ label: "Open updates panel", action: "open-inspector", id: "updates", variant: "btn--tonal", size: "btn--icon", iconOnly: true, icon: icon("i-layout-rightbar-open-line", true) })}
</div>
<aside class="sidebar" id="app-sidebar" aria-label="Primary navigation">
  <div class="sidebar__top">
    <div class="sidebar__brand">${brandMark()}<span class="brand-wordmark">${esc(BRAND_NAME)}</span></div>
    <nav class="sidebar__scroll" aria-label="Workspace navigation" data-slot="nav"></nav>
  </div>
  <div class="account" data-slot="account"></div>
</aside>
<div class="nav-backdrop" data-action="close-nav" aria-hidden="true"></div>
<div class="main">
  <header class="topbar" data-slot="topbar"></header>
  <div class="workspace-stage" data-slot="stage" data-inspector-open="false">
    <main class="view" id="main" tabindex="-1" data-slot="view"></main>
    <div class="inspector-backdrop" data-slot="inspector-backdrop" data-action="close-inspector" data-open="false" aria-hidden="true"></div>
    <aside class="inspector" id="context-inspector" data-slot="inspector" data-open="false" aria-label="Contextual details"></aside>
  </div>
</div>`;
}

export function navMarkup(role, currentPage) {
  const items = NAVIGATION[role]
    .map((item) => {
      const current = item.key === currentPage ? ' aria-current="page"' : "";
      return `<li><a class="nav-link" href="#${esc(item.key)}" data-action="go" data-id="${esc(item.key)}"${current}>${icon(item.icon, true)}<span>${esc(item.label)}</span></a></li>`;
    })
    .join("");
  return `<ul class="nav-list">${items}</ul>`;
}

export function accountMarkup({ name, role, currentPage }) {
  const isCoordinator = role === ROLES.coordinator;
  const subLabel = isCoordinator ? "Coordinator · 6 slots" : STUDENT_GROUP;
  const targetRole = isCoordinator ? ROLES.student : ROLES.coordinator;
  const switchLabel = isCoordinator
    ? "Switch to Student view"
    : "Switch to Coordinator view";
  const settingsCurrent =
    currentPage === "settings" ? ' aria-current="page"' : "";
  return `<div class="account__card">
  <div class="account__identity">
    ${avatarMarkup(name, "md")}
    <span class="account__copy">
      <span class="account__name">${esc(name)}</span>
      <span class="account__role">${esc(subLabel)}</span>
    </span>
  </div>
  <a class="account__settings" href="#settings" data-action="go" data-id="settings" aria-label="Workspace settings" title="Settings"${settingsCurrent}>${icon("i-settings-1-line", true)}</a>
</div>
<button class="account__switch" type="button" data-action="switch-role" data-id="${targetRole}">${esc(switchLabel)}</button>`;
}

export function topbarMarkup({
  page,
  subtitle = "",
  triggers = [],
  primaryAction = "",
  activeInspector = null,
}) {
  const title = PAGE_TITLES[page] ?? PAGE_TITLES.overview;
  const subHtml = subtitle ? `<div class="topbar__sub">${subtitle}</div>` : "";
  const triggerButtons = triggers
    .map((item) => {
      const expanded = activeInspector === item.id;
      return `<button class="btn topbar__trigger" type="button" data-action="open-inspector" data-id="${esc(item.id)}" aria-controls="context-inspector" aria-expanded="${expanded}">${icon(item.icon, true)}<span>${esc(item.label)}</span></button>`;
    })
    .join("");
  return `<div class="topbar__heading">${subHtml}<h1 class="page-title" id="page-title" tabindex="-1">${esc(title)}</h1></div><div class="topbar__actions">${triggerButtons}${primaryAction}</div>`;
}
