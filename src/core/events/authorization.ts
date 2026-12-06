import { UserRole } from "@prisma/client";
import { prisma } from "../db/prisma";
import type { ParsedChannel } from "./channels";

export interface RealtimeUser {
  id: string;
  roles: UserRole[];
}

function isStaff(user: RealtimeUser): boolean {
  return (
    user.roles.includes(UserRole.ADMINISTRATOR) ||
    user.roles.includes(UserRole.SECRETARY)
  );
}

const THESIS_MEMBER = (userId: string) => ({
  OR: [{ student: { userId } }, { coordinator: { userId } }],
});

async function canSubscribeToConversation(
  user: RealtimeUser,
  channelId: string,
): Promise<boolean> {
  const participant = await prisma.conversationParticipant.findUnique({
    where: {
      conversationId_userId: {
        conversationId: channelId,
        userId: user.id,
      },
    },
    select: { id: true },
  });
  return participant !== null;
}

async function canSubscribeToThesis(
  user: RealtimeUser,
  channelId: string,
): Promise<boolean> {
  if (isStaff(user)) {
    return true;
  }
  const thesis = await prisma.thesis.findFirst({
    where: { id: channelId, ...THESIS_MEMBER(user.id) },
    select: { id: true },
  });
  return thesis !== null;
}

async function canSubscribeToCoordinator(
  user: RealtimeUser,
  channelId: string,
): Promise<boolean> {
  if (isStaff(user) || user.roles.includes(UserRole.STUDENT)) {
    return true;
  }
  const profile = await prisma.coordinatorProfile.findFirst({
    where: { id: channelId, userId: user.id },
    select: { id: true },
  });
  return profile !== null;
}

async function canSubscribeToCommittee(
  user: RealtimeUser,
  channelId: string,
): Promise<boolean> {
  if (isStaff(user)) {
    return true;
  }
  const member = await prisma.committeeMember.findFirst({
    where: { committeeId: channelId, userId: user.id },
    select: { id: true },
  });
  return member !== null;
}

async function canSubscribeToDefense(
  user: RealtimeUser,
  channelId: string,
): Promise<boolean> {
  if (isStaff(user)) {
    return true;
  }
  const slot = await prisma.defenseSlot.findFirst({
    where: {
      id: channelId,
      OR: [
        { committee: { members: { some: { userId: user.id } } } },
        { thesis: THESIS_MEMBER(user.id) },
      ],
    },
    select: { id: true },
  });
  return slot !== null;
}

export async function canSubscribe(
  user: RealtimeUser,
  channel: ParsedChannel,
): Promise<boolean> {
  switch (channel.kind) {
    case "conversation":
      return canSubscribeToConversation(user, channel.id);
    case "thesis":
      return canSubscribeToThesis(user, channel.id);
    case "coordinator":
      return canSubscribeToCoordinator(user, channel.id);
    case "committee":
      return canSubscribeToCommittee(user, channel.id);
    case "defense":
      return canSubscribeToDefense(user, channel.id);
  }
}
