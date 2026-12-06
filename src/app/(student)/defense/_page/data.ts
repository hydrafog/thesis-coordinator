import { ThesisStatus } from "@prisma/client";
import { prisma } from "@/core/db/prisma";
import { createDownloadUrl } from "@/core/storage/signed-url";
import type { DossierView } from "@/features/defense/presentation/dossier-checklist";

export function loadStudentDefenseProfile(userId: string) {
  return prisma.studentProfile.findUnique({
    where: { userId },
    include: {
      user: true,
      theses: {
        where: { status: { not: ThesisStatus.PROPOSED } },
        orderBy: { createdAt: "desc" },
        include: {
          defenseSlot: {
            include: {
              committee: true,
              gradingSession: {
                include: {
                  grades: true,
                  minutes: true,
                },
              },
            },
          },
          defenseFile: {
            include: {
              items: true,
            },
          },
        },
      },
    },
  });
}

export type StudentDefenseProfile = NonNullable<
  Awaited<ReturnType<typeof loadStudentDefenseProfile>>
>;
type StudentThesis = StudentDefenseProfile["theses"][number];
export type DefenseDossier = NonNullable<StudentThesis["defenseFile"]>;
export type DefenseSlotRecord = NonNullable<StudentThesis["defenseSlot"]>;
export type DefenseGradingSession = NonNullable<
  DefenseSlotRecord["gradingSession"]
>;

export function deriveFinalGrade(
  session: DefenseGradingSession | null,
  userId: string,
) {
  const isFinalized = session?.state === "CLOSED";
  const finalAverage =
    isFinalized && typeof session?.finalAverage === "number"
      ? session.finalAverage
      : null;
  const minutesPdfUrl =
    isFinalized && session?.minutes?.pdfKey
      ? createDownloadUrl(session.minutes.pdfKey, userId)
      : null;
  return { isFinalized, finalAverage, minutesPdfUrl };
}

export function buildDossierViews(
  dossier: DefenseDossier | null,
  studentProfile: StudentDefenseProfile | null,
  activeThesis: StudentThesis | null,
  userId: string,
): DossierView[] {
  return dossier
    ? [
        {
          id: dossier.id,
          thesisId: dossier.thesisId,
          studentName: studentProfile?.user.name ?? "Student",
          thesisTitle: activeThesis?.title ?? "",
          state: dossier.state,
          feedback: dossier.feedback,
          items: dossier.items.map((item) => ({
            id: item.id,
            type: item.type,
            name: item.name,
            fileKey: item.fileKey,
            downloadUrl: item.fileKey
              ? createDownloadUrl(item.fileKey, userId)
              : null,
            status: item.status,
          })),
        },
      ]
    : [];
}
