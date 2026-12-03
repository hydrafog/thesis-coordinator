"use client";

import React, { useCallback, useSyncExternalStore } from "react";
import {
  ACCENTS,
  ACCENT_LABELS,
  DEFAULT_APPEARANCE,
  THEME_LABELS,
  THEME_MODES,
  ZOOM_PRESETS,
  applyAppearance,
  readAppearance,
  saveAppearance,
  subscribeAppearance,
  type AppearanceState,
} from "./appearance";
import { Icon } from "./icon";

let currentAppearance: AppearanceState = DEFAULT_APPEARANCE;
let initialized = false;
const storeListeners = new Set<() => void>();
let unsubscribeWindow: (() => void) | null = null;

function notifyStore(next: AppearanceState): void {
  if (
    next.themeMode === currentAppearance.themeMode &&
    next.accent === currentAppearance.accent &&
    next.zoom === currentAppearance.zoom
  ) {
    return;
  }
  currentAppearance = next;
  storeListeners.forEach((listener) => listener());
}

function ensureClientInitialized(): void {
  if (!initialized && typeof window !== "undefined") {
    initialized = true;
    currentAppearance = applyAppearance(readAppearance());
  }
}

function subscribeStore(listener: () => void): () => void {
  ensureClientInitialized();
  if (storeListeners.size === 0 && typeof window !== "undefined") {
    unsubscribeWindow = subscribeAppearance((next) => {
      notifyStore(next);
    });
  }
  storeListeners.add(listener);
  return () => {
    storeListeners.delete(listener);
    if (storeListeners.size === 0 && unsubscribeWindow) {
      unsubscribeWindow();
      unsubscribeWindow = null;
    }
  };
}

function getClientSnapshot(): AppearanceState {
  ensureClientInitialized();
  return currentAppearance;
}

function getServerSnapshot(): AppearanceState {
  return DEFAULT_APPEARANCE;
}

export function useAppearance(): {
  appearance: AppearanceState;
  updateAppearance: (patch: Partial<AppearanceState>) => void;
} {
  const appearance = useSyncExternalStore(
    subscribeStore,
    getClientSnapshot,
    getServerSnapshot,
  );

  const updateAppearance = useCallback((patch: Partial<AppearanceState>) => {
    ensureClientInitialized();
    const next = saveAppearance({ ...currentAppearance, ...patch });
    notifyStore(next);
  }, []);

  return { appearance, updateAppearance };
}

export function AppearanceSettings() {
  const { appearance, updateAppearance } = useAppearance();

  return (
    <section className="card form-grid" aria-labelledby="appearance-heading">
      <div className="section__head">
        <h2 className="section__label" id="appearance-heading">
          Appearance
        </h2>
        <span className="section__count">Saved in this browser</span>
      </div>

      <div className="setting">
        <div className="setting__label">
          <strong>Theme</strong>
          <span className="muted">Light or dark appearance</span>
        </div>
        <div className="setting__control">
          <div className="choice-group" role="radiogroup" aria-label="Theme">
            {THEME_MODES.map((mode) => (
              <label className="choice" key={mode}>
                <input
                  type="radio"
                  name="themeMode"
                  value={mode}
                  checked={appearance.themeMode === mode}
                  onChange={() => updateAppearance({ themeMode: mode })}
                />
                <span className="choice__label">{THEME_LABELS[mode]}</span>
              </label>
            ))}
          </div>
        </div>
      </div>

      <div className="setting">
        <div className="setting__label">
          <strong>Color palette</strong>
          <span className="muted">
            Ink accent for buttons, marks, and focus
          </span>
        </div>
        <div className="setting__control">
          <div
            className="choice-group"
            role="radiogroup"
            aria-label="Color palette"
          >
            {ACCENTS.map((accent) => (
              <label className="swatch-card" key={accent}>
                <input
                  type="radio"
                  name="accent"
                  value={accent}
                  checked={appearance.accent === accent}
                  onChange={() => updateAppearance({ accent })}
                />
                <span
                  className="swatch"
                  data-accent={accent}
                  aria-hidden="true"
                >
                  <i />
                  <i />
                  <i />
                </span>
                <span className="swatch-card__label">
                  {ACCENT_LABELS[accent]}
                </span>
              </label>
            ))}
          </div>
        </div>
      </div>

      <div className="setting">
        <div className="setting__label">
          <strong>Scale and zoom</strong>
          <span className="muted">Magnification of the whole site</span>
        </div>
        <div className="setting__control">
          <div
            className="choice-group"
            role="radiogroup"
            aria-label="Website scale"
          >
            {ZOOM_PRESETS.map((zoom) => (
              <label className="choice" key={zoom}>
                <input
                  type="radio"
                  name="zoom"
                  value={zoom}
                  checked={appearance.zoom === zoom}
                  onChange={() => updateAppearance({ zoom })}
                />
                <span className="choice__label num">{zoom}%</span>
              </label>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}

export function AccountAppearancePicker() {
  const { appearance, updateAppearance } = useAppearance();
  const isDark = appearance.themeMode === "dark";

  return (
    <div className="account__appearance">
      <button
        className="btn btn--ghost btn--block account__action"
        type="button"
        aria-pressed={isDark}
        onClick={() =>
          updateAppearance({ themeMode: isDark ? "light" : "dark" })
        }
      >
        <Icon name={isDark ? "sun-line" : "moon-line"} small />
        <span>{isDark ? "Light mode" : "Dark mode"}</span>
      </button>

      <div
        className="account__swatches"
        role="group"
        aria-label="Accent color palette"
      >
        {ACCENTS.map((accent) => {
          const active = appearance.accent === accent;
          return (
            <button
              key={accent}
              type="button"
              className="account__swatch-btn"
              aria-label={`${ACCENT_LABELS[accent]} palette`}
              aria-pressed={active}
              title={ACCENT_LABELS[accent]}
              onClick={() => updateAppearance({ accent })}
            >
              <span
                className="swatch account__swatch-dot"
                data-accent={accent}
                aria-hidden="true"
              />
            </button>
          );
        })}
      </div>
    </div>
  );
}
