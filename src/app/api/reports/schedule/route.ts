import { UserRole } from "@prisma/client";
import { requireRole, requireUser } from "@/core/auth/guards";
import { prisma } from "@/core/db/prisma";
import { DomainError } from "@/core/errors/domain-error";
import { errorResponse } from "@/core/errors/mapper";
import {
  formatScheduleCsv,
  formatSchedulePdf,
  type ScheduleExportRow,
} from "@/core/reports/export-formatters";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  try {
    const user = await requireUser();
    requireRole(user, UserRole.ADMINISTRATOR, UserRole.SECRETARY);

    const { searchParams } = new URL(request.url);
    const format = (searchParams.get("format") ?? "csv").toLowerCase();
    if (format !== "csv" && format !== "pdf") {
      throw new DomainError(
        "validation_failed",
        "Unsupported export format. Expected csv or pdf.",
      );
    }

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

    const rows: ScheduleExportRow[] = slots.map((slot) => ({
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

    if (format === "pdf") {
      const pdfBuffer = formatSchedulePdf(rows);
      return new Response(new Uint8Array(pdfBuffer), {
        status: 200,
        headers: {
          "Content-Type": "application/pdf",
          "Content-Disposition": 'attachment; filename="defense-schedule.pdf"',
          "Cache-Control": "no-store",
        },
      });
    }

    const csv = formatScheduleCsv(rows);
    return new Response(csv, {
      status: 200,
      headers: {
        "Content-Type": "text/csv; charset=utf-8",
        "Content-Disposition": 'attachment; filename="defense-schedule.csv"',
        "Cache-Control": "no-store",
      },
    });
  } catch (error) {
    return errorResponse(error);
  }
}
