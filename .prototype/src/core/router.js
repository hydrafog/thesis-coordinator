import {
  DEFAULT_PAGES,
  EXTRA_PAGES,
  NAVIGATION,
} from "../config/navigation.js";

export function pagesFor(role) {
  const navPages = NAVIGATION[role].flatMap((group) =>
    group.items.map((item) => item.key),
  );
  return [...navPages, ...(EXTRA_PAGES[role] ?? [])];
}

export function resolvePage(requested, role) {
  const allowed = pagesFor(role);
  if (allowed.includes(requested)) {
    return requested;
  }
  return DEFAULT_PAGES[role] ?? "my-thesis";
}

export function pageFromHash(hash) {
  try {
    return decodeURIComponent(String(hash ?? "").replace(/^#/, ""));
  } catch {
    return "";
  }
}

export function navigateTo(page) {
  const target = `#${page}`;
  if (globalThis.location.hash === target) {
    return false;
  }
  globalThis.location.hash = target;
  return true;
}

export function correctHash(page) {
  globalThis.history.replaceState(null, "", `#${page}`);
}
