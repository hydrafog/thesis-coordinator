"use client";

import {
  AuthBrand,
  DemoSignInCard,
  GoogleSignInCard,
} from "./sign-in-form/parts";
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
    <div className="form-grid" style={{ width: "100%", maxWidth: "440px" }}>
      <AuthBrand />

      <GoogleSignInCard
        googleEnabled={googleEnabled}
        allowedDomains={allowedDomains}
        form={form}
      />

      {demoAuthEnabled ? (
        <DemoSignInCard googleEnabled={googleEnabled} form={form} />
      ) : null}
    </div>
  );
}
