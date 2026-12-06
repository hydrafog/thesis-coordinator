"use client";

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import { Button } from "./button";
import { Icon } from "./icon";

export interface InspectorPayload {
  id: string;
  title: string;
  subtitle?: string;
  body: React.ReactNode;
}

export interface TopbarTriggerItem {
  id: string;
  label: string;
  icon: string;
  dot?: boolean;
  onSelect: () => void;
}

interface InspectorContextValue {
  active: InspectorPayload | null;
  rendered: InspectorPayload | null;
  openInspector: (payload: InspectorPayload) => void;
  toggleInspector: (payload: InspectorPayload) => void;
  closeInspector: () => void;
  clearRendered: () => void;
  triggers: TopbarTriggerItem[];
  setTriggers: (items: TopbarTriggerItem[]) => void;
  primaryAction: React.ReactNode;
  setPrimaryAction: (node: React.ReactNode) => void;
  subtitleOverride: string | null;
  setSubtitleOverride: (text: string | null) => void;
}

interface InspectorSlotState {
  active: InspectorPayload | null;
  rendered: InspectorPayload | null;
}

const INSPECTOR_CLOSE_FALLBACK_MS = 520;

const InspectorContext = createContext<InspectorContextValue | null>(null);

export function InspectorProvider({ children }: { children: React.ReactNode }) {
  const [slot, setSlot] = useState<InspectorSlotState>({
    active: null,
    rendered: null,
  });
  const [triggers, setTriggers] = useState<TopbarTriggerItem[]>([]);
  const [primaryAction, setPrimaryAction] = useState<React.ReactNode>(null);
  const [subtitleOverride, setSubtitleOverride] = useState<string | null>(null);

  const closeInspector = useCallback(() => {
    setSlot((prev) => ({ active: null, rendered: prev.rendered }));
  }, []);

  const clearRendered = useCallback(() => {
    setSlot((prev) => (prev.active ? prev : { active: null, rendered: null }));
  }, []);

  const openInspector = useCallback((payload: InspectorPayload) => {
    setSlot({ active: payload, rendered: payload });
  }, []);

  const toggleInspector = useCallback((payload: InspectorPayload) => {
    setSlot((prev) =>
      prev.active?.id === payload.id
        ? { active: null, rendered: prev.rendered }
        : { active: payload, rendered: payload },
    );
  }, []);

  useEffect(() => {
    if (!slot.active) return;
    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") closeInspector();
    }
    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, [slot.active, closeInspector]);

  const value = useMemo<InspectorContextValue>(
    () => ({
      active: slot.active,
      rendered: slot.rendered,
      openInspector,
      toggleInspector,
      closeInspector,
      clearRendered,
      triggers,
      setTriggers,
      primaryAction,
      setPrimaryAction,
      subtitleOverride,
      setSubtitleOverride,
    }),
    [
      slot.active,
      slot.rendered,
      openInspector,
      toggleInspector,
      closeInspector,
      clearRendered,
      triggers,
      primaryAction,
      subtitleOverride,
    ],
  );

  return (
    <InspectorContext.Provider value={value}>
      {children}
    </InspectorContext.Provider>
  );
}

export function useInspector(): InspectorContextValue {
  const ctx = useContext(InspectorContext);
  if (!ctx) {
    return {
      active: null,
      rendered: null,
      openInspector: () => undefined,
      toggleInspector: () => undefined,
      closeInspector: () => undefined,
      clearRendered: () => undefined,
      triggers: [],
      setTriggers: () => undefined,
      primaryAction: null,
      setPrimaryAction: () => undefined,
      subtitleOverride: null,
      setSubtitleOverride: () => undefined,
    };
  }
  return ctx;
}

export function PageTopbarTriggers({
  items,
  primaryAction = null,
  subtitle = null,
}: {
  items: TopbarTriggerItem[];
  primaryAction?: React.ReactNode;
  subtitle?: string | null;
}) {
  const { setTriggers, setPrimaryAction, setSubtitleOverride } = useInspector();

  useEffect(() => {
    setTriggers(items);
    return () => setTriggers([]);
  }, [items, setTriggers]);

  useEffect(() => {
    setPrimaryAction(primaryAction);
    return () => setPrimaryAction(null);
  }, [primaryAction, setPrimaryAction]);

  useEffect(() => {
    setSubtitleOverride(subtitle);
    return () => setSubtitleOverride(null);
  }, [subtitle, setSubtitleOverride]);

  return null;
}

export function InspectorDrawer() {
  const { active, rendered, closeInspector, clearRendered } = useInspector();
  const isOpen = active !== null;
  const content = active ?? rendered;

  useEffect(() => {
    if (isOpen || !rendered) return;
    const timer = window.setTimeout(clearRendered, INSPECTOR_CLOSE_FALLBACK_MS);
    return () => window.clearTimeout(timer);
  }, [isOpen, rendered, clearRendered]);

  function handleTransitionEnd(event: React.TransitionEvent<HTMLElement>) {
    if (isOpen || event.target !== event.currentTarget) return;
    if (event.propertyName === "transform" || event.propertyName === "width") {
      clearRendered();
    }
  }

  return (
    <>
      <div
        className="inspector-backdrop"
        data-open={isOpen}
        aria-hidden="true"
        onClick={closeInspector}
      />
      <aside
        className="inspector"
        id="context-inspector"
        data-open={isOpen}
        aria-label="Details panel"
        aria-hidden={!isOpen || undefined}
        inert={!isOpen || undefined}
        onTransitionEnd={handleTransitionEnd}
      >
        {content ? (
          <div className="inspector__inner">
            <div className="inspector__head">
              <div className="inspector__titles">
                {content.subtitle ? (
                  <span className="inspector__subtitle">
                    {content.subtitle}
                  </span>
                ) : null}
                <h2 className="inspector__title">{content.title}</h2>
              </div>
              <Button
                label="Close"
                variant="ghost"
                iconOnly
                icon={<Icon name="close-line" small />}
                onClick={closeInspector}
              />
            </div>
            <div className="inspector__body">{content.body}</div>
          </div>
        ) : null}
      </aside>
    </>
  );
}
