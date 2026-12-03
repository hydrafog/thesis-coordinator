import { redirect } from "next/navigation";
import { getSessionUser } from "@/core/auth/session";
import { MessagesWorkspace } from "@/features/messaging/presentation/messages-workspace";

interface PageProps {
  searchParams?: Promise<{ c?: string }>;
}

export default async function MessagesPage({ searchParams }: PageProps) {
  const user = await getSessionUser();
  if (!user) {
    redirect("/sign-in");
  }
  const params = searchParams ? await searchParams : {};

  return (
    <main id="main">
      <MessagesWorkspace
        user={user}
        basePath="/coordinator/messages"
        requestedId={params.c ?? null}
      />
    </main>
  );
}
