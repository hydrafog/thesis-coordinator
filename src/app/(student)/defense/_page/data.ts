import { ItemStatus, ThesisStatus } from "@prisma/client";
import { prisma } from "@/core/db/prisma";
import { createDownloadUrl } from "@/core/storage/signed-url";
import { DEFAULT_DOSSIER_ITEMS } from "@/features/defense/data/dossier-repository";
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
          items: DEFAULT_DOSSIER_ITEMS.map((def) => {
            const existing = dossier.items.find((i) => i.type === def.type);
            if (existing) {
              return {
                id: existing.id,
                type: existing.type,
                name: existing.name,
                fileKey: existing.fileKey,
                downloadUrl: existing.fileKey
                  ? createDownloadUrl(existing.fileKey, userId)
                  : null,
                status: existing.status,
              };
            }
            return {
              id: `missing-${def.type}`,
              type: def.type,
              name: def.name,
              fileKey: null,
              downloadUrl: null,
              status: ItemStatus.PENDING,
            };
          }),
        },
      ]
    : [];
}
