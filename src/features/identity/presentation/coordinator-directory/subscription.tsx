"use client";

import { useCallback } from "react";
import { EVENT_CHANNELS, REALTIME_EVENTS } from "@/core/events/channels";
import { useChannel } from "@/core/events/client";
import type { CoordinatorDirectoryItem } from "../../domain/user";
import { parseCapacityPayload, type CapacityOverride } from "./model";

function CoordinatorCapacitySubscription({
  coordinatorId,
  onCapacityChanged,
}: {
  coordinatorId: string;
  onCapacityChanged: (id: string, override: CapacityOverride) => void;
}) {
  const handleCapacity = useCallback(
    (raw: unknown) => {
      const override = parseCapacityPayload(raw, coordinatorId);
      if (override) {
        onCapacityChanged(coordinatorId, override);
      }
    },
    [coordinatorId, onCapacityChanged],
  );

  useChannel(EVENT_CHANNELS.coordinator(coordinatorId), {
    [REALTIME_EVENTS.CAPACITY_CHANGED]: handleCapacity,
  });

  return null;
}

export function CapacitySubscriptions({
  coordinators,
  onCapacityChanged,
}: {
  coordinators: CoordinatorDirectoryItem[];
  onCapacityChanged: (id: string, override: CapacityOverride) => void;
}) {
  return (
    <>
      {coordinators.map((item) => (
        <CoordinatorCapacitySubscription
          key={item.id}
          coordinatorId={item.id}
          onCapacityChanged={onCapacityChanged}
        />
      ))}
    </>
  );
}
