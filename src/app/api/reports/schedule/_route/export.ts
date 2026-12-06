import { prisma } from "@/core/db/prisma";
import { DomainError } from "@/core/errors/domain-error";
import type { ScheduleExportRow } from "@/core/reports/export-formatters";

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

export async function loadScheduleRows(): Promise<ScheduleExportRow[]> {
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
          coordinator: {
            include: {
              user: { select: { name: true, email: true } },
            },
          },
        },
      },
    },
    orderBy: [{ date: "asc" }, { order: "asc" }, { startTime: "asc" }],
  });

  return slots.map((slot) => ({
    date: slot.date.toISOString().slice(0, 10),
    startTime: slot.startTime,
    endTime: slot.endTime,
    room: slot.room,
    committeeName: slot.committee?.name ?? "Unassigned Committee",
    studentName: slot.thesis?.student.user.name ?? "Unassigned",
    studentEmail: slot.thesis?.student.user.email ?? "",
    thesisTitle: slot.thesis?.title ?? "Unassigned slot",
    supervisorName:
      slot.thesis?.coordinator?.user.name ??
      slot.thesis?.coordinator?.user.email ??
      "Unassigned",
    status: slot.status,
  }));
}
