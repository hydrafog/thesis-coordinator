import {
  DEFAULT_TEXT_SIZE,
  DEFAULT_THEME,
  DEFAULT_ZOOM,
  TEXT_SIZE_PRESETS,
  THEME_MODES,
  ZOOM_PRESETS,
} from "../config/constants.js";

export function applyAppearance(appearance) {
  const root = globalThis.document.documentElement;
  root.dataset.themeMode = THEME_MODES.includes(appearance.themeMode)
    ? appearance.themeMode
    : DEFAULT_THEME;
  root.dataset.textSize = TEXT_SIZE_PRESETS.includes(appearance.textSize)
    ? appearance.textSize
    : DEFAULT_TEXT_SIZE;
  root.dataset.zoom = ZOOM_PRESETS.includes(appearance.zoom)
    ? appearance.zoom
    : DEFAULT_ZOOM;
}
