import Link from "next/link";
import type { SessionUser } from "@/core/auth/session";
import { getMaxUploadBytes } from "@/core/config/app-config";
import { prisma } from "@/core/db/prisma";
import type { ConversationSummary } from "../domain/conversation";
import { loadInbox, loadMessages } from "../service/messaging-service";
import { ChatPanel } from "./chat-panel";
import {
  ConversationList,
  type ConversationListItem,
} from "./conversation-list";

export interface MessagesWorkspaceProps {
  user: SessionUser;
  basePath: string;
  requestedId: string | null;
}

async function enrichConversations(
  conversations: ConversationSummary[],
): Promise<ConversationListItem[]> {
  const metadataRows =
    conversations.length > 0
      ? await prisma.conversation.findMany({
          where: { id: { in: conversations.map((c) => c.id) } },
          select: {
            id: true,
            thesisId: true,
            thesis: { select: { status: true } },
          },
        })
      : [];
  const metadataById = new Map(metadataRows.map((row) => [row.id, row]));

  return conversations.map((conversation) => {
    const meta = metadataById.get(conversation.id);
    return {
      ...conversation,
      thesisId: meta?.thesisId ?? null,
      thesisStatus: meta?.thesis?.status ?? null,
    };
  });
}

function MessagesLocked({ basePath }: { basePath: string }) {
  const isAdvisor = basePath.startsWith("/coordinator");
  return (
    <section className="chat--locked">
      <h2 className="section__label">Messages open after topic approval</h2>
      <p className="muted-block">
        {isAdvisor
          ? "Private messages open automatically once you approve a student topic proposal."
          : "Once your advisor approves your topic proposal, your private conversation appears here."}
      </p>
      <Link
        className="btn btn--primary"
        href={isAdvisor ? "/students" : "/supervision"}
      >
        {isAdvisor ? "Open My Students" : "Back to My Thesis"}
      </Link>
    </section>
  );
}

export async function MessagesWorkspace({
  user,
  basePath,
  requestedId,
}: MessagesWorkspaceProps) {
  const conversations = await loadInbox(user);
  const enrichedConversations = await enrichConversations(conversations);

  const active =
    enrichedConversations.find(
      (conversation) => conversation.id === requestedId,
    ) ??
    enrichedConversations[0] ??
    null;

  if (!active) {
    return <MessagesLocked basePath={basePath} />;
  }

  const messages = await loadMessages(user, active.id);
  const singleClass = enrichedConversations.length <= 1 ? " chat--single" : "";

  return (
    <div className={`chat${singleClass}`}>
      <ConversationList
        conversations={enrichedConversations}
        activeId={active.id}
        basePath={basePath}
      />
      <ChatPanel
        key={active.id}
        conversationId={active.id}
        currentUserId={user.id}
        counterpartName={active.counterpartName}
        thesisTitle={active.thesisTitle}
        thesisId={active.thesisId}
        basePath={basePath}
        initialMessages={messages}
        maxBytes={getMaxUploadBytes()}
      />
    </div>
  );
}
