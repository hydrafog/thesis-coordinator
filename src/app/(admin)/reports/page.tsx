import React from "react";
import { redirect } from "next/navigation";
import { getSessionUser } from "@/core/auth/session";
import { ReportsViewer } from "@/features/reports/reports-viewer";
import { loadReportsData, toAuditViews } from "./_page/data";
import { ExportsSection, ReportMetrics } from "./_page/sections";

export const dynamic = "force-dynamic";

export default async function AdminReportsPage() {
  const user = await getSessionUser();
  if (!user) {
    redirect("/sign-in");
  }

  const { auditEvents, ...counts } = await loadReportsData();
  const auditViews = toAuditViews(auditEvents);

  return (
    <main className="stack" id="main">
      <ReportMetrics counts={counts} />

      <ExportsSection />

      <section className="card">
        <div className="section__head">
          <h2 className="section__label">Audit log</h2>
          <span className="section__count">
            {auditViews.length} recorded{" "}
            {auditViews.length === 1 ? "event" : "events"}
          </span>
        </div>
        <ReportsViewer events={auditViews} />
      </section>
    </main>
  );
}
