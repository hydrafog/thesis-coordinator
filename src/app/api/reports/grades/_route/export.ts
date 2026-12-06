import { prisma } from "@/core/db/prisma";
import { DomainError } from "@/core/errors/domain-error";
import type { GradeExportRow } from "@/core/reports/export-formatters";

export function parseExportFormat(request: Request): "csv" | "pdf" {
  const { searchParams } = new URL(request.url);
  const format = (searchParams.get("format") ?? "csv").toLowerCase();
  if (format !== "csv" && format !== "pdf") {
    throw new DomainError(
      "validation_failed",
      "Unsupported export format. Expected csv or pdf.",
    );
  }
  return format;
}

export async function loadGradeRows(): Promise<GradeExportRow[]> {
  const slots = await prisma.defenseSlot.findMany({
    include: {
      committee: {
        select: { name: true },
      },
      thesis: {
        include: {
          student: {
            include: {
              user: { select: { name: true, email: true } },
            },
          },
        },
      },
      gradingSession: {
        include: {
          minutes: {
            select: { status: true },
          },
        },
      },
    },
    orderBy: [{ date: "asc" }, { order: "asc" }, { startTime: "asc" }],
  });

  return slots
    .filter((slot) => slot.thesis !== null)
    .map((slot) => ({
      date: slot.date.toISOString().slice(0, 10),
      committeeName: slot.committee?.name ?? "Unassigned Committee",
      studentName: slot.thesis?.student.user.name ?? "Student",
      studentEmail: slot.thesis?.student.user.email ?? "",
      thesisTitle: slot.thesis?.title ?? "",
      finalAverage: slot.gradingSession?.finalAverage ?? null,
      gradingState: slot.gradingSession?.state ?? "NOT_STARTED",
      minutesStatus: slot.gradingSession?.minutes?.status ?? "NONE",
    }));
}
