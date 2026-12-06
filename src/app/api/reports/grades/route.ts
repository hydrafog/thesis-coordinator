import { UserRole } from "@prisma/client";
import { requireRole, requireUser } from "@/core/auth/guards";
import { errorResponse } from "@/core/errors/mapper";
import {
  formatGradesCsv,
  formatGradesPdf,
} from "@/core/reports/export-formatters";
import { loadGradeRows, parseExportFormat } from "./_route/export";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  try {
    const user = await requireUser();
    requireRole(user, UserRole.ADMINISTRATOR, UserRole.SECRETARY);

    const format = parseExportFormat(request);
    const rows = await loadGradeRows();

    if (format === "pdf") {
      const pdfBuffer = formatGradesPdf(rows);
      return new Response(new Uint8Array(pdfBuffer), {
        status: 200,
        headers: {
          "Content-Type": "application/pdf",
          "Content-Disposition": 'attachment; filename="final-grades.pdf"',
          "Cache-Control": "no-store",
        },
      });
    }

    const csv = formatGradesCsv(rows);
    return new Response(csv, {
      status: 200,
      headers: {
        "Content-Type": "text/csv; charset=utf-8",
        "Content-Disposition": 'attachment; filename="final-grades.csv"',
        "Cache-Control": "no-store",
      },
    });
  } catch (error) {
    return errorResponse(error);
  }
}
