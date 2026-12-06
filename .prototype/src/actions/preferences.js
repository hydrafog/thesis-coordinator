import {
  LIMITS,
  ROLES,
  TEXT_SIZE_PRESETS,
  THEME_MODES,
  ZOOM_PRESETS,
} from "../config/constants.js";
import { cleanText } from "../core/validation.js";

export function switchRole(state, role) {
  if (!Object.values(ROLES).includes(role) || role === state.role) {
    return { changed: false, message: "" };
  }
  state.role = role;
  state.ui.inspector = null;
  return { changed: true, message: "" };
}

export function setThemeMode(state, mode) {
  if (!THEME_MODES.includes(mode)) {
    return { changed: false, message: "" };
  }
  state.appearance.themeMode = mode;
  return {
    changed: true,
    message: mode === "dark" ? "Dark screen on." : "Light screen on.",
  };
}

export function setTextSize(state, textSize) {
  if (!TEXT_SIZE_PRESETS.includes(textSize)) {
    return { changed: false, message: "" };
  }
  state.appearance.textSize = textSize;
  return { changed: true, message: `Text size set to ${textSize}%.` };
}

export function setZoom(state, zoom) {
  if (!ZOOM_PRESETS.includes(zoom)) {
    return { changed: false, message: "" };
  }
  state.appearance.zoom = zoom;
  return { changed: true, message: `Page zoom set to ${zoom}%.` };
}

export function saveDisplayName(state, displayName) {
  const name = cleanText(displayName, LIMITS.displayName);
  if (!name) {
    return { changed: false, message: "Enter a display name." };
  }
  state.preferences[state.role].name = name;
  return { changed: true, message: "Display name saved." };
}
