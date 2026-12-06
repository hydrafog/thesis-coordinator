"use client";

import React, { useCallback, useSyncExternalStore } from "react";
import {
  DEFAULT_APPEARANCE,
  TEXT_SIZE_PRESETS,
  THEME_LABELS,
  THEME_MODES,
  ZOOM_PRESETS,
  applyAppearance,
  readAppearance,
  saveAppearance,
  subscribeAppearance,
  type AppearanceState,
} from "./appearance";

let currentAppearance: AppearanceState = DEFAULT_APPEARANCE;
let initialized = false;
const storeListeners = new Set<() => void>();
let unsubscribeWindow: (() => void) | null = null;

function notifyStore(next: AppearanceState): void {
  if (
    next.themeMode === currentAppearance.themeMode &&
    next.textSize === currentAppearance.textSize &&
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

interface AppearanceFieldProps {
  appearance: AppearanceState;
  updateAppearance: (patch: Partial<AppearanceState>) => void;
  prefix: string;
}

function ThemeModeField({
  appearance,
  updateAppearance,
  prefix,
}: AppearanceFieldProps) {
  return (
    <div className="field">
      <span className="field__label">Light or dark screen</span>
      <div
        className="choice-group"
        role="radiogroup"
        aria-label="Light or dark screen"
      >
        {THEME_MODES.map((mode) => (
          <label className="choice" key={mode}>
            <input
              type="radio"
              name={`${prefix}-themeMode`}
              value={mode}
              checked={appearance.themeMode === mode}
              onChange={() => updateAppearance({ themeMode: mode })}
            />
            <span className="choice__label">{THEME_LABELS[mode]}</span>
          </label>
        ))}
      </div>
    </div>
  );
}

function TextSizeField({
  appearance,
  updateAppearance,
  prefix,
}: AppearanceFieldProps) {
  return (
    <div className="field">
      <span className="field__label">Text size</span>
      <div className="choice-group" role="radiogroup" aria-label="Text size">
        {TEXT_SIZE_PRESETS.map((size) => (
          <label className="choice" key={size}>
            <input
              type="radio"
              name={`${prefix}-textSize`}
              value={size}
              checked={appearance.textSize === size}
              onChange={() => updateAppearance({ textSize: size })}
            />
            <span className="choice__label num">{size}%</span>
          </label>
        ))}
      </div>
    </div>
  );
}

function ZoomField({
  appearance,
  updateAppearance,
  prefix,
}: AppearanceFieldProps) {
  return (
    <div className="field">
      <span className="field__label">Page zoom</span>
      <div className="choice-group" role="radiogroup" aria-label="Page zoom">
        {ZOOM_PRESETS.map((zoom) => (
          <label className="choice" key={zoom}>
            <input
              type="radio"
              name={`${prefix}-zoom`}
              value={zoom}
              checked={appearance.zoom === zoom}
              onChange={() => updateAppearance({ zoom })}
            />
            <span className="choice__label num">{zoom}%</span>
          </label>
        ))}
      </div>
    </div>
  );
}

function AppearanceFields(props: AppearanceFieldProps) {
  return (
    <>
      <ThemeModeField {...props} />

      <TextSizeField {...props} />

      <ZoomField {...props} />
    </>
  );
}

export function AppearanceSettings({ compact = false }: { compact?: boolean }) {
  const { appearance, updateAppearance } = useAppearance();

  if (compact) {
    return (
      <div className="form-grid">
        <AppearanceFields
          appearance={appearance}
          updateAppearance={updateAppearance}
          prefix="inspector"
        />
      </div>
    );
  }

  return (
    <section className="card form-grid" aria-labelledby="appearance-heading">
      <div className="section__head">
        <h2 className="section__label" id="appearance-heading">
          Display settings
        </h2>
        <span className="section__count">
          Saved automatically on this device
        </span>
      </div>
      <AppearanceFields
        appearance={appearance}
        updateAppearance={updateAppearance}
        prefix="page"
      />
    </section>
  );
}
