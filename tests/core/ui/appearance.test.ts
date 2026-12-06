import { afterEach, describe, expect, it, vi } from "vitest";
import {
  APPEARANCE_STORAGE_KEY,
  DEFAULT_APPEARANCE,
  TEXT_SIZE_PRESETS,
  THEME_MODES,
  ZOOM_PRESETS,
  applyAppearance,
  getAppearanceBootScript,
  normalizeAppearance,
  readAppearance,
  saveAppearance,
  subscribeAppearance,
  type AppearanceState,
} from "@/core/ui/appearance/state";

interface MockEnvironment {
  storage: Map<string, string>;
  dataset: Record<string, string>;
  dispatchStorageEvent: (key: string | null, newValue: string | null) => void;
}

function installBrowserDoubles(options?: {
  throwOnGet?: boolean;
  throwOnSet?: boolean;
}): MockEnvironment {
  const storage = new Map<string, string>();
  const dataset: Record<string, string> = {};
  const target = new EventTarget();

  const localStorageDouble = {
    getItem(key: string): string | null {
      if (options?.throwOnGet) {
        throw new Error("Storage read blocked");
      }
      return storage.get(key) ?? null;
    },
    setItem(key: string, value: string): void {
      if (options?.throwOnSet) {
        throw new Error("Storage write blocked");
      }
      storage.set(key, value);
    },
    removeItem(key: string): void {
      storage.delete(key);
    },
    clear(): void {
      storage.clear();
    },
    get length(): number {
      return storage.size;
    },
    key(index: number): string | null {
      return Array.from(storage.keys())[index] ?? null;
    },
  };

  const windowDouble = {
    localStorage: localStorageDouble,
    addEventListener: target.addEventListener.bind(target),
    removeEventListener: target.removeEventListener.bind(target),
    dispatchEvent: target.dispatchEvent.bind(target),
  };

  const documentDouble = {
    documentElement: { dataset },
  };

  vi.stubGlobal("window", windowDouble);
  vi.stubGlobal("document", documentDouble);

  return {
    storage,
    dataset,
    dispatchStorageEvent(key: string | null, newValue: string | null) {
      const event = new Event("storage") as Event & {
        key: string | null;
        newValue: string | null;
      };
      event.key = key;
      event.newValue = newValue;
      target.dispatchEvent(event);
    },
  };
}

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("appearance normalization and defaults", () => {
  it("falls back to defaults for null, primitives, arrays, and empty objects", () => {
    expect(normalizeAppearance(null)).toEqual(DEFAULT_APPEARANCE);
    expect(normalizeAppearance(undefined)).toEqual(DEFAULT_APPEARANCE);
    expect(normalizeAppearance("dark")).toEqual(DEFAULT_APPEARANCE);
    expect(normalizeAppearance(["dark", "115", "110"])).toEqual(
      DEFAULT_APPEARANCE,
    );
    expect(normalizeAppearance({})).toEqual(DEFAULT_APPEARANCE);
  });

  it("preserves every valid theme, textSize, and zoom combination", () => {
    for (const themeMode of THEME_MODES) {
      for (const textSize of TEXT_SIZE_PRESETS) {
        for (const zoom of ZOOM_PRESETS) {
          expect(normalizeAppearance({ themeMode, textSize, zoom })).toEqual({
            themeMode,
            textSize,
            zoom,
          });
        }
      }
    }
  });

  it("replaces out-of-list values field-by-field while keeping valid siblings", () => {
    expect(
      normalizeAppearance({
        themeMode: "dark",
        textSize: "200",
        zoom: "120",
      }),
    ).toEqual({
      themeMode: "dark",
      textSize: "100",
      zoom: "120",
    });

    expect(
      normalizeAppearance({
        themeMode: "sepia",
        textSize: "115",
        zoom: "140",
      }),
    ).toEqual({
      themeMode: "light",
      textSize: "115",
      zoom: "100",
    });
  });
});

describe("appearance storage, DOM application, and cross-component sync", () => {
  it("returns defaults safely when window is unavailable during SSR", () => {
    expect(readAppearance()).toEqual(DEFAULT_APPEARANCE);
  });

  it("falls back to defaults on corrupt JSON, oversized payloads, or storage errors", () => {
    const env = installBrowserDoubles();
    env.storage.set(APPEARANCE_STORAGE_KEY, "{not-valid-json");
    expect(readAppearance()).toEqual(DEFAULT_APPEARANCE);

    env.storage.set(
      APPEARANCE_STORAGE_KEY,
      JSON.stringify({ themeMode: "dark", pad: "x".repeat(2000) }),
    );
    expect(readAppearance()).toEqual(DEFAULT_APPEARANCE);

    vi.unstubAllGlobals();
    installBrowserDoubles({ throwOnGet: true });
    expect(readAppearance()).toEqual(DEFAULT_APPEARANCE);
  });

  it("persists normalized settings, updates documentElement dataset, and notifies subscribers", () => {
    const env = installBrowserDoubles();
    const received: AppearanceState[] = [];
    const unsubscribe = subscribeAppearance((state) => {
      received.push(state);
    });

    const saved = saveAppearance({
      themeMode: "dark",
      textSize: "115",
      zoom: "110",
    });

    expect(saved).toEqual({
      themeMode: "dark",
      textSize: "115",
      zoom: "110",
    });
    expect(env.dataset).toEqual({
      themeMode: "dark",
      textSize: "115",
      zoom: "110",
    });
    expect(JSON.parse(env.storage.get(APPEARANCE_STORAGE_KEY) ?? "{}")).toEqual(
      saved,
    );
    expect(readAppearance()).toEqual(saved);
    expect(received).toEqual([saved]);

    unsubscribe();
    saveAppearance({ themeMode: "light", textSize: "130", zoom: "120" });
    expect(received).toHaveLength(1);
  });

  it("keeps applying DOM state and notifying subscribers when storage writes throw", () => {
    const env = installBrowserDoubles({ throwOnSet: true });
    const received: AppearanceState[] = [];
    const unsubscribe = subscribeAppearance((state) => {
      received.push(state);
    });

    const saved = saveAppearance({
      themeMode: "dark",
      textSize: "130",
      zoom: "120",
    });

    expect(saved).toEqual({
      themeMode: "dark",
      textSize: "130",
      zoom: "120",
    });
    expect(env.dataset).toEqual({
      themeMode: "dark",
      textSize: "130",
      zoom: "120",
    });
    expect(received).toEqual([saved]);
    unsubscribe();
  });

  it("synchronizes cross-tab storage events only for the appearance key", () => {
    const env = installBrowserDoubles();
    const received: AppearanceState[] = [];
    const unsubscribe = subscribeAppearance((state) => {
      received.push(state);
    });

    env.dispatchStorageEvent(
      "unrelated.key",
      JSON.stringify({ themeMode: "dark" }),
    );
    expect(received).toEqual([]);

    env.dispatchStorageEvent(
      APPEARANCE_STORAGE_KEY,
      JSON.stringify({ themeMode: "dark", textSize: "115", zoom: "110" }),
    );
    expect(received).toEqual([
      { themeMode: "dark", textSize: "115", zoom: "110" },
    ]);
    expect(env.dataset).toEqual({
      themeMode: "dark",
      textSize: "115",
      zoom: "110",
    });

    unsubscribe();
  });

  it("normalizes values before writing dataset in applyAppearance", () => {
    const env = installBrowserDoubles();
    const applied = applyAppearance({
      themeMode: "invalid" as AppearanceState["themeMode"],
      textSize: "115",
      zoom: "999" as AppearanceState["zoom"],
    });

    expect(applied).toEqual({
      themeMode: "light",
      textSize: "115",
      zoom: "100",
    });
    expect(env.dataset).toEqual({
      themeMode: "light",
      textSize: "115",
      zoom: "100",
    });
  });
});

describe("pre-paint appearance boot script", () => {
  it("applies allow-listed values from storage before hydration and ignores legacy/invalid entries", () => {
    const script = getAppearanceBootScript();
    expect(script).toContain(APPEARANCE_STORAGE_KEY);
    expect(script).not.toContain("eval(");

    const runScript = new Function("localStorage", "document", script) as (
      storage: { getItem: (key: string) => string | null },
      doc: { documentElement: { dataset: Record<string, string> } },
    ) => void;

    const validDataset: Record<string, string> = {
      themeMode: "light",
      textSize: "100",
      zoom: "100",
    };
    runScript(
      {
        getItem: () =>
          JSON.stringify({ themeMode: "dark", textSize: "130", zoom: "120" }),
      },
      { documentElement: { dataset: validDataset } },
    );
    expect(validDataset).toEqual({
      themeMode: "dark",
      textSize: "130",
      zoom: "120",
    });

    const guardedDataset: Record<string, string> = {
      themeMode: "light",
      textSize: "100",
      zoom: "100",
    };
    runScript(
      {
        getItem: () =>
          JSON.stringify({
            themeMode: "dark",
            textSize: "xss<script>",
            zoom: "140",
          }),
      },
      { documentElement: { dataset: guardedDataset } },
    );
    expect(guardedDataset).toEqual({
      themeMode: "dark",
      textSize: "100",
      zoom: "100",
    });

    const corruptDataset: Record<string, string> = {
      themeMode: "light",
      textSize: "100",
      zoom: "100",
    };
    expect(() =>
      runScript(
        { getItem: () => "{corrupt" },
        { documentElement: { dataset: corruptDataset } },
      ),
    ).not.toThrow();
    expect(corruptDataset).toEqual({
      themeMode: "light",
      textSize: "100",
      zoom: "100",
    });
  });
});
