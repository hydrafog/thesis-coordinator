import React from "react";
import { redirect } from "next/navigation";
import { getSessionUser } from "@/core/auth/session";
import { slotRepository } from "@/features/defense/data/slot-repository";
import { DefenseTabs } from "@/features/defense/presentation/defense-tabs";
import { buildGradingView } from "./_page/grading";
import { summarizeCommittees, toSlotViews } from "./_page/mapping";

export const dynamic = "force-dynamic";

interface PageProps {
  searchParams?: Promise<{ tab?: string; slotId?: string; scope?: string }>;
}

export default async function CoordinatorSchedulePage({
  searchParams,
}: PageProps) {
  const [user, slots, params] = await Promise.all([
    getSessionUser(),
    slotRepository.findAll(),
    searchParams
      ? searchParams
      : Promise.resolve<{
          tab?: string;
          slotId?: string;
          scope?: string;
        }>({}),
  ]);

  if (!user) {
    redirect("/sign-in");
  }

  const activeTab = params.tab === "grading" ? "grading" : "schedule";
  const slotDtos = toSlotViews(slots);

  const committees = summarizeCommittees(slots);

  const gradingContent =
    activeTab === "grading"
      ? await buildGradingView(user, slots, params)
      : null;

  return (
    <main id="main">
      <DefenseTabs
        activeTab={activeTab}
        slots={slotDtos}
        committees={committees}
        gradingContent={gradingContent}
      />
    </main>
  );
}
