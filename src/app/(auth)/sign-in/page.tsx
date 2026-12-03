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
    <main id="main" className="auth-page">
      <div className="auth-page__inner">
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
