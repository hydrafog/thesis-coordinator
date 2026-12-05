export const APPEARANCE_STORAGE_KEY = "thesis-coordinator.appearance.v1";

export const THEME_MODES = ["light", "dark"] as const;
export const ACCENTS = [
  "vermilion",
  "pink",
  "teal",
  "amber",
  "violet",
] as const;
export const ZOOM_PRESETS = ["125", "140", "155"] as const;

export type ThemeMode = (typeof THEME_MODES)[number];
export type AccentPalette = (typeof ACCENTS)[number];
export type ZoomPreset = (typeof ZOOM_PRESETS)[number];

export interface AppearanceState {
  themeMode: ThemeMode;
  accent: AccentPalette;
  zoom: ZoomPreset;
}

export const DEFAULT_APPEARANCE: Readonly<AppearanceState> = Object.freeze({
  themeMode: "light",
  accent: "vermilion",
  zoom: "140",
});

export const THEME_LABELS: Readonly<Record<ThemeMode, string>> = Object.freeze({
  light: "Light",
  dark: "Dark",
});

export const ACCENT_LABELS: Readonly<Record<AccentPalette, string>> =
  Object.freeze({
    vermilion: "Vermilion",
    pink: "Pink",
    teal: "Teal",
    amber: "Amber",
    violet: "Violet",
  });

const APPEARANCE_EVENT = "thesis-coordinator:appearance-change";
const MAX_STORAGE_LENGTH = 1024;

function isThemeMode(value: unknown): value is ThemeMode {
  return (
    typeof value === "string" &&
    (THEME_MODES as readonly string[]).includes(value)
  );
}

function isAccentPalette(value: unknown): value is AccentPalette {
  return (
    typeof value === "string" && (ACCENTS as readonly string[]).includes(value)
  );
}

function isZoomPreset(value: unknown): value is ZoomPreset {
  return (
    typeof value === "string" &&
    (ZOOM_PRESETS as readonly string[]).includes(value)
  );
}

export function normalizeAppearance(raw: unknown): AppearanceState {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) {
    return { ...DEFAULT_APPEARANCE };
  }

  const record = raw as Record<string, unknown>;
  return {
    themeMode: isThemeMode(record["themeMode"])
      ? record["themeMode"]
      : DEFAULT_APPEARANCE.themeMode,
    accent: isAccentPalette(record["accent"])
      ? record["accent"]
      : DEFAULT_APPEARANCE.accent,
    zoom: isZoomPreset(record["zoom"])
      ? record["zoom"]
      : DEFAULT_APPEARANCE.zoom,
  };
}

function parseAppearanceJson(raw: string | null | undefined): AppearanceState {
  if (
    typeof raw !== "string" ||
    raw.trim().length === 0 ||
    raw.length > MAX_STORAGE_LENGTH
  ) {
    return { ...DEFAULT_APPEARANCE };
  }

  try {
    return normalizeAppearance(JSON.parse(raw));
  } catch {
    return { ...DEFAULT_APPEARANCE };
  }
}

export function readAppearance(): AppearanceState {
  if (typeof window === "undefined") {
    return { ...DEFAULT_APPEARANCE };
  }

  try {
    const stored = window.localStorage.getItem(APPEARANCE_STORAGE_KEY);
    if (stored === null) {
      return { ...DEFAULT_APPEARANCE };
    }
    return parseAppearanceJson(stored);
  } catch {
    return { ...DEFAULT_APPEARANCE };
  }
}

export function applyAppearance(appearance: AppearanceState): AppearanceState {
  const normalized = normalizeAppearance(appearance);
  if (typeof document !== "undefined" && document.documentElement) {
    document.documentElement.dataset["themeMode"] = normalized.themeMode;
    document.documentElement.dataset["accent"] = normalized.accent;
    document.documentElement.dataset["zoom"] = normalized.zoom;
  }
  return normalized;
}

function writeStoredAppearance(state: AppearanceState): boolean {
  if (typeof window === "undefined") {
    return false;
  }
  try {
    window.localStorage.setItem(APPEARANCE_STORAGE_KEY, JSON.stringify(state));
    return true;
  } catch {
    return false;
  }
}

export function saveAppearance(appearance: AppearanceState): AppearanceState {
  const normalized = applyAppearance(appearance);
  writeStoredAppearance(normalized);

  if (typeof window !== "undefined" && typeof CustomEvent === "function") {
    window.dispatchEvent(
      new CustomEvent<AppearanceState>(APPEARANCE_EVENT, {
        detail: normalized,
      }),
    );
  }
  return normalized;
}

export function subscribeAppearance(
  listener: (appearance: AppearanceState) => void,
): () => void {
  if (typeof window === "undefined") {
    return () => undefined;
  }

  const handleAppearanceEvent = (event: Event) => {
    const detail = (event as CustomEvent<unknown>).detail;
    listener(normalizeAppearance(detail));
  };

  const handleStorageEvent = (event: StorageEvent) => {
    if (event.key !== null && event.key !== APPEARANCE_STORAGE_KEY) {
      return;
    }
    const next =
      event.newValue !== null
        ? parseAppearanceJson(event.newValue)
        : readAppearance();
    applyAppearance(next);
    listener(next);
  };

  window.addEventListener(APPEARANCE_EVENT, handleAppearanceEvent);
  window.addEventListener("storage", handleStorageEvent);

  return () => {
    window.removeEventListener(APPEARANCE_EVENT, handleAppearanceEvent);
    window.removeEventListener("storage", handleStorageEvent);
  };
}

const APPEARANCE_BOOT_SCRIPT = `(function(){try{var raw=localStorage.getItem(${JSON.stringify(APPEARANCE_STORAGE_KEY)});if(!raw||raw.length>${MAX_STORAGE_LENGTH})return;var parsed=JSON.parse(raw);if(!parsed||typeof parsed!=="object"||Array.isArray(parsed))return;var root=document.documentElement;var modes=${JSON.stringify(THEME_MODES)};var accents=${JSON.stringify(ACCENTS)};var zooms=${JSON.stringify(ZOOM_PRESETS)};root.dataset.themeMode=modes.indexOf(parsed.themeMode)!==-1?parsed.themeMode:${JSON.stringify(DEFAULT_APPEARANCE.themeMode)};root.dataset.accent=accents.indexOf(parsed.accent)!==-1?parsed.accent:${JSON.stringify(DEFAULT_APPEARANCE.accent)};root.dataset.zoom=zooms.indexOf(parsed.zoom)!==-1?parsed.zoom:${JSON.stringify(DEFAULT_APPEARANCE.zoom)};}catch(_err){return;}})();`;

export function getAppearanceBootScript(): string {
  return APPEARANCE_BOOT_SCRIPT;
}
