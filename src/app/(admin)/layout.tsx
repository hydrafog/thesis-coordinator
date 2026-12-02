import React from "react";
import { WorkspaceLayout } from "@/features/identity/presentation/workspace-layout";

export default function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <WorkspaceLayout>{children}</WorkspaceLayout>;
}
