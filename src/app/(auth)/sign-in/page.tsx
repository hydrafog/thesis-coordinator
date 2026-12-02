import React from "react";
import { redirect } from "next/navigation";
import { defaultHomePathForRoles } from "@/core/auth/domain";
import { getSessionUser } from "@/core/auth/session";
import { getAuthConfig } from "@/core/config/app-config";
import { SignInForm } from "@/features/identity/presentation/sign-in-form";

export const dynamic = "force-dynamic";

interface PageProps {
  searchParams?: Promise<{ callbackUrl?: string }>;
}

export default async function SignInPage({ searchParams }: PageProps) {
  const user = await getSessionUser();
  if (user) {
    redirect(defaultHomePathForRoles(user.roles));
  }
  const params = searchParams ? await searchParams : {};
  const authConfig = getAuthConfig();

  return (
    <main
      id="main"
      style={{
        minHeight: "100vh",
        overflowY: "auto",
        display: "grid",
        placeItems: "center",
        padding: "var(--space-6)",
      }}
    >
      <div style={{ width: "min(100%, 30rem)" }}>
        <SignInForm
          googleEnabled={authConfig.googleEnabled}
          demoAuthEnabled={authConfig.demoAuthEnabled}
          allowedDomains={authConfig.allowedDomains}
          callbackUrl={params.callbackUrl ?? "/"}
        />
      </div>
    </main>
  );
}
