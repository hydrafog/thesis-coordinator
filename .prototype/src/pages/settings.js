import {
  PAGE_TITLES,
  THEME_MODES,
  ZOOM_PRESETS,
} from "../config/constants.js";
import { esc } from "../core/html.js";
import { pagesFor } from "../core/router.js";
import { sectionHeading } from "../components/section-heading.js";

const THEME_LABELS = Object.freeze({ light: "Light", dark: "Dark" });

function themeChoices(current) {
  return THEME_MODES.map(
    (mode) =>
      `<label class="choice"><input type="radio" name="themeMode" value="${mode}" data-change="theme-mode"${current === mode ? " checked" : ""}><span class="choice__label">${esc(THEME_LABELS[mode])}</span></label>`,
  ).join("");
}

function zoomChoices(current) {
  return ZOOM_PRESETS.map(
    (zoom) =>
      `<label class="choice"><input type="radio" name="zoom" value="${zoom}" data-change="zoom"${current === zoom ? " checked" : ""}><span class="choice__label">${esc(zoom)}%</span></label>`,
  ).join("");
}

export function renderSettings({ state }) {
  const preference = state.preferences[state.role];
  const pages = pagesFor(state.role).filter((key) => key !== "settings");
  const pageOptions = pages
    .map(
      (key) =>
        `<option value="${esc(key)}"${preference.defaultPage === key ? " selected" : ""}>${esc(PAGE_TITLES[key])}</option>`,
    )
    .join("");
  const { themeMode, zoom } = state.appearance;
  return `<form class="card form-grid" data-submit="settings" novalidate>
  ${sectionHeading("Workspace preferences")}
  <div class="setting">
    <div class="setting__label"><label class="field__label" for="display-name">Display name</label></div>
    <div class="setting__control"><input class="input" id="display-name" name="displayName" required maxlength="60" value="${esc(preference.name)}"></div>
  </div>
  <div class="setting">
    <div class="setting__label"><label class="field__label" for="default-page">Start page</label></div>
    <div class="setting__control"><select class="select" id="default-page" name="defaultPage">${pageOptions}</select></div>
  </div>
  <div class="setting">
    <div class="setting__label"><strong>Notifications</strong><span class="muted">Show calm toast confirmations for updates</span></div>
    <div class="setting__control"><label class="choice"><input type="checkbox" name="alerts" value="on"${preference.alerts ? " checked" : ""}><span class="choice__label">Show status notifications</span></label></div>
  </div>
  <div class="setting">
    <div class="setting__label"><strong>Appearance</strong><span class="muted">Monochrome paper light or harmonized stone dark</span></div>
    <div class="setting__control"><div class="choice-group" role="radiogroup" aria-label="Appearance">${themeChoices(themeMode)}</div></div>
  </div>
  <div class="setting">
    <div class="setting__label"><strong>Interface scale</strong><span class="muted">Native 100% default with optional accessibility magnification</span></div>
    <div class="setting__control"><div class="choice-group" role="radiogroup" aria-label="Interface scale">${zoomChoices(zoom)}</div></div>
  </div>
  <div class="cluster">
    <button class="btn btn--primary" type="submit">Save preferences</button>
    <span class="muted" role="status" id="settings-feedback"></span>
  </div>
</form>`;
}
