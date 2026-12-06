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
  openInspector: (payload: InspectorPayload) => void;
  toggleInspector: (payload: InspectorPayload) => void;
  closeInspector: () => void;
  triggers: TopbarTriggerItem[];
  setTriggers: (items: TopbarTriggerItem[]) => void;
  primaryAction: React.ReactNode;
  setPrimaryAction: (node: React.ReactNode) => void;
  subtitleOverride: string | null;
  setSubtitleOverride: (text: string | null) => void;
}

const InspectorContext = createContext<InspectorContextValue | null>(null);

export function InspectorProvider({ children }: { children: React.ReactNode }) {
  const [active, setActive] = useState<InspectorPayload | null>(null);
  const [triggers, setTriggers] = useState<TopbarTriggerItem[]>([]);
  const [primaryAction, setPrimaryAction] = useState<React.ReactNode>(null);
  const [subtitleOverride, setSubtitleOverride] = useState<string | null>(null);

  const closeInspector = useCallback(() => {
    setActive(null);
  }, []);

  const openInspector = useCallback((payload: InspectorPayload) => {
    setActive(payload);
  }, []);

  const toggleInspector = useCallback((payload: InspectorPayload) => {
    setActive((prev) => (prev?.id === payload.id ? null : payload));
  }, []);

  useEffect(() => {
    if (!active) return;
    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") setActive(null);
    }
    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, [active]);

  const value = useMemo<InspectorContextValue>(
    () => ({
      active,
      openInspector,
      toggleInspector,
      closeInspector,
      triggers,
      setTriggers,
      primaryAction,
      setPrimaryAction,
      subtitleOverride,
      setSubtitleOverride,
    }),
    [
      active,
      openInspector,
      toggleInspector,
      closeInspector,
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
      openInspector: () => undefined,
      toggleInspector: () => undefined,
      closeInspector: () => undefined,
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
  const { active, closeInspector } = useInspector();
  const isOpen = active !== null;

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
      >
        {active ? (
          <>
            <div className="inspector__head">
              <div className="inspector__titles">
                {active.subtitle ? (
                  <span className="inspector__subtitle">{active.subtitle}</span>
                ) : null}
                <h2 className="inspector__title">{active.title}</h2>
              </div>
              <Button
                label="Close"
                variant="ghost"
                iconOnly
                icon={<Icon name="close-line" small />}
                onClick={closeInspector}
              />
            </div>
            <div className="inspector__body">{active.body}</div>
          </>
        ) : null}
      </aside>
    </>
  );
}
