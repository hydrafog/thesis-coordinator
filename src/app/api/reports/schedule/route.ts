import { UserRole } from "@prisma/client";
import { requireRole, requireUser } from "@/core/auth/guards";
import { errorResponse } from "@/core/errors/mapper";
import {
  formatScheduleCsv,
  formatSchedulePdf,
} from "@/core/reports/export-formatters";
import { loadScheduleRows, parseExportFormat } from "./_route/export";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  try {
    const user = await requireUser();
    requireRole(user, UserRole.ADMINISTRATOR, UserRole.SECRETARY);

    const format = parseExportFormat(request);
    const rows = await loadScheduleRows();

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
