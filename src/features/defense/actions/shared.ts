import { UserRole } from "@prisma/client";
import { publishEvent } from "@/core/events/bus";
import { EVENT_CHANNELS, REALTIME_EVENTS } from "@/core/events/channels";

export const STAFF_ROLES: UserRole[] = [
  UserRole.ADMINISTRATOR,
  UserRole.SECRETARY,
];

export async function publishSlotChanged(payload: {
  action: "scheduled" | "reordered" | "deleted";
  slotId?: string;
  slotIds?: string[];
  committeeId?: string | null;
  thesisId?: string | null;
  actorId: string;
}) {
  const channels = new Set<string>();
  if (payload.slotId) {
    channels.add(EVENT_CHANNELS.defense(payload.slotId));
  }
  if (payload.slotIds) {
    for (const id of payload.slotIds) {
      channels.add(EVENT_CHANNELS.defense(id));
    }
  }
  if (payload.committeeId) {
    channels.add(EVENT_CHANNELS.committee(payload.committeeId));
  }
  if (payload.thesisId) {
    channels.add(EVENT_CHANNELS.thesis(payload.thesisId));
  }

  await Promise.all(
    Array.from(channels).map((channel) =>
      publishEvent({
        channel,
        event: REALTIME_EVENTS.DEFENSE_SLOT_CHANGED,
        payload,
        excludeUserId: payload.actorId,
      }),
    ),
  );
}
