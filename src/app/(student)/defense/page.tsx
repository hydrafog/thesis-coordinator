import React from "react";
import { redirect } from "next/navigation";
import { DossierState } from "@prisma/client";
import { getSessionUser } from "@/core/auth/session";
import {
  buildDossierViews,
  deriveFinalGrade,
  loadStudentDefenseProfile,
} from "./_page/data";
import {
  DefenseSlotCard,
  DossierCard,
  DossierReturnedBanner,
  FinalGradeCard,
} from "./_page/sections";

export const dynamic = "force-dynamic";

export default async function StudentDefensePage() {
  const user = await getSessionUser();
  if (!user) {
    redirect("/sign-in");
  }

  const studentProfile = await loadStudentDefenseProfile(user.id);

  const activeThesis = studentProfile?.theses[0] ?? null;
  const slot = activeThesis?.defenseSlot ?? null;
  const dossier = activeThesis?.defenseFile ?? null;
  const session = slot?.gradingSession ?? null;
  const { isFinalized, finalAverage, minutesPdfUrl } = deriveFinalGrade(
    session,
    user.id,
  );

  const dossierViews = buildDossierViews(
    dossier,
    studentProfile,
    activeThesis,
    user.id,
  );

  return (
    <main className="stack" id="main">
      {dossier?.state === DossierState.RETURNED ? (
        <DossierReturnedBanner dossier={dossier} />
      ) : null}

      <DossierCard dossier={dossier} dossierViews={dossierViews} />

      <DefenseSlotCard slot={slot} />

      <FinalGradeCard
        session={session}
        isFinalized={isFinalized}
        finalAverage={finalAverage}
        minutesPdfUrl={minutesPdfUrl}
      />
    </main>
  );
}
