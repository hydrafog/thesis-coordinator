"use client";

import { DEMO_ACCOUNTS, DEMO_LOCAL_PASS } from "@/core/auth/demo-accounts";
import { Button } from "@/core/ui/button";
import { BrandMark } from "@/core/ui/icon";
import { StatusBadge } from "@/core/ui/status-badge";
import type { SignInFormState } from "./use-sign-in-form";

function demoRoleLabel(roleHint: string): string {
  if (roleHint === "Administrator") {
    return "Admin";
  }
  if (roleHint === "Coordinator") {
    return "Advisor";
  }
  return roleHint;
}

export function AuthBrand() {
  return (
    <div className="auth-brand">
      <div className="auth-brand__lockup">
        <BrandMark />
        <span className="brand-wordmark">Thesara</span>
      </div>
      <p className="auth-brand__sub">
        Bachelor thesis supervision and defense management
      </p>
    </div>
  );
}

export function GoogleSignInCard({
  googleEnabled,
  allowedDomains,
  form,
}: {
  googleEnabled: boolean;
  allowedDomains: string[];
  form: SignInFormState;
}) {
  return (
    <section className="card auth-card" aria-labelledby="sign-in-heading">
      <div className="auth-card__head">
        <div className="auth-card__title-row">
          <h1 className="card__title" id="sign-in-heading">
            Sign in
          </h1>
          <StatusBadge status="submitted" label={allowedDomains.join(", ")} />
        </div>
        <p className="card__lead">Use your university account to continue.</p>
      </div>

      <div className="section">
        {googleEnabled ? (
          <Button
            variant="primary"
            className="btn--block"
            disabled={form.pending}
            onClick={form.handleGoogleSignIn}
          >
            Continue with Google Workspace
          </Button>
        ) : (
          <p className="feedback feedback--info">
            University single sign-on is disabled locally. Use a demo account
            below.
          </p>
        )}
        <p className="muted">Allowed domains: {allowedDomains.join(", ")}.</p>
      </div>
    </section>
  );
}

function DemoQuickFill({ form }: { form: SignInFormState }) {
  return (
    <div className="auth-card__demo">
      <span className="section__count">Quick-fill by role</span>
      <div className="auth-card__demo-grid">
        {DEMO_ACCOUNTS.map((demo) => {
          const roleLabel = demoRoleLabel(demo.roleHint);
          return (
            <Button
              key={demo.email}
              size="sm"
              variant="tonal"
              title={`Fill ${roleLabel} account (${demo.email})`}
              onClick={() => {
                form.setEmail(demo.email);
                form.setPassword(DEMO_LOCAL_PASS);
                form.setError(null);
              }}
            >
              {roleLabel}
            </Button>
          );
        })}
      </div>
    </div>
  );
}

function CredentialFields({ form }: { form: SignInFormState }) {
  return (
    <>
      <div className="field">
        <label className="field__label" htmlFor="signin-email">
          Email
        </label>
        <input
          id="signin-email"
          className="input"
          type="email"
          name="email"
          autoComplete="email"
          placeholder="student@student.univ.edu"
          value={form.email}
          onChange={(event) => form.setEmail(event.target.value)}
          required
        />
      </div>

      <div className="field">
        <label className="field__label" htmlFor="signin-password">
          Password
        </label>
        <input
          id="signin-password"
          className="input"
          type="password"
          name="password"
          autoComplete="current-password"
          placeholder="Enter password"
          value={form.password}
          onChange={(event) => form.setPassword(event.target.value)}
          required
        />
      </div>
    </>
  );
}

export function DemoSignInCard({
  googleEnabled,
  form,
}: {
  googleEnabled: boolean;
  form: SignInFormState;
}) {
  return (
    <section className="card auth-card" aria-labelledby="demo-sign-in-heading">
      <form
        className="form-grid"
        onSubmit={form.handleCredentialsSubmit}
        noValidate
      >
        <div className="section__head">
          <h2 className="section__label" id="demo-sign-in-heading">
            Demo accounts
          </h2>
          <StatusBadge status="draft" label="Local preview" />
        </div>

        <DemoQuickFill form={form} />

        <CredentialFields form={form} />

        {form.error ? (
          <p role="alert" className="feedback feedback--error">
            {form.error}
          </p>
        ) : null}

        <Button
          type="submit"
          variant={googleEnabled ? "secondary" : "primary"}
          className="btn--block"
          disabled={form.pending}
        >
          {form.pending ? "Signing in..." : "Sign in"}
        </Button>
      </form>
    </section>
  );
}
