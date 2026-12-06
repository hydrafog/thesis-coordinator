"use client";

import { AuthBrand, SignInCard } from "./sign-in-form/parts";
import { useSignInForm } from "./sign-in-form/use-sign-in-form";

export interface SignInFormProps {
  googleEnabled: boolean;
  demoAuthEnabled: boolean;
  allowedDomains: string[];
  callbackUrl?: string;
}

export function SignInForm({
  googleEnabled,
  demoAuthEnabled,
  allowedDomains,
  callbackUrl = "/",
}: SignInFormProps) {
  const form = useSignInForm(callbackUrl);

  return (
    <div className="auth-page__inner">
      <AuthBrand />

      <SignInCard
        googleEnabled={googleEnabled}
        demoAuthEnabled={demoAuthEnabled}
        allowedDomains={allowedDomains}
        form={form}
      />
    </div>
  );
}
