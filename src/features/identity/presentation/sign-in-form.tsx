"use client";

import React, { useState } from "react";
import { signIn } from "next-auth/react";
import { useRouter } from "next/navigation";
import { DEMO_ACCOUNTS, DEMO_LOCAL_PASS } from "@/core/auth/demo-accounts";
import { Button } from "@/core/ui/button";
import { StatusBadge } from "@/core/ui/status-badge";

export interface SignInFormProps {
  googleEnabled: boolean;
  demoAuthEnabled: boolean;
  allowedDomains: string[];
  callbackUrl?: string;
}

function demoRoleLabel(roleHint: string): string {
  if (roleHint === "Administrator") {
    return "Admin";
  }
  return roleHint;
}

export function SignInForm({
  googleEnabled,
  demoAuthEnabled,
  allowedDomains,
  callbackUrl = "/",
}: SignInFormProps) {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  async function handleCredentialsSubmit(event: React.FormEvent) {
    event.preventDefault();
    setError(null);
    setPending(true);
    try {
      const result = await signIn("credentials", {
        email,
        password,
        redirect: false,
        callbackUrl,
      });
      if (!result || result.error) {
        setError("Invalid email or password, or account is not active.");
        setPending(false);
        return;
      }
      router.push(result.url ?? "/");
      router.refresh();
    } catch {
      setError("Sign-in failed. Please try again.");
      setPending(false);
    }
  }

  async function handleGoogleSignIn() {
    setError(null);
    setPending(true);
    await signIn("google", { callbackUrl });
  }

  return (
    <div className="form-grid" style={{ width: "100%", maxWidth: "28rem" }}>
      <section className="card auth-card" aria-labelledby="sign-in-heading">
        <div className="auth-card__head">
          <div className="auth-card__title-row">
            <h1 className="card__title" id="sign-in-heading">
              Sign in
            </h1>
            <StatusBadge status="submitted" label={allowedDomains.join(", ")} />
          </div>
          <p className="card__lead">Use an institutional account or email.</p>
        </div>

        <div className="section">
          <div className="section__head">
            <h2 className="section__label">Institutional account</h2>
            <span className="section__count">Single sign-on</span>
          </div>

          {googleEnabled ? (
            <Button
              variant="primary"
              className="btn--block"
              disabled={pending}
              onClick={handleGoogleSignIn}
            >
              Google Workspace
            </Button>
          ) : (
            <p className="feedback feedback--info">
              Institutional sign-in is not configured here. Use a demo account
              below.
            </p>
          )}
          <p className="muted">
            Allowed institutional domains: {allowedDomains.join(", ")}.
          </p>
        </div>
      </section>

      {demoAuthEnabled && (
        <section
          className="card auth-card"
          aria-labelledby="demo-sign-in-heading"
        >
          <form
            className="form-grid"
            onSubmit={handleCredentialsSubmit}
            noValidate
          >
            <div className="section__head">
              <h2 className="section__label" id="demo-sign-in-heading">
                Demo accounts
              </h2>
              <StatusBadge status="draft" label="Local evaluation" />
            </div>

            <div className="auth-card__demo">
              <span className="section__count">
                Quick-fill by role (fills email &amp; demo password)
              </span>
              <div className="auth-card__demo-grid">
                {DEMO_ACCOUNTS.map((demo) => {
                  const roleLabel = demoRoleLabel(demo.roleHint);
                  return (
                    <Button
                      key={demo.email}
                      size="sm"
                      variant="outline"
                      title={`Fill ${roleLabel} account (${demo.email})`}
                      onClick={() => {
                        setEmail(demo.email);
                        setPassword(DEMO_LOCAL_PASS);
                        setError(null);
                      }}
                    >
                      Sign in as {roleLabel.toLowerCase()}
                    </Button>
                  );
                })}
              </div>
            </div>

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
                value={email}
                onChange={(event) => setEmail(event.target.value)}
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
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                required
              />
            </div>

            {error && (
              <p role="alert" className="feedback feedback--error">
                {error}
              </p>
            )}

            <Button
              type="submit"
              variant={googleEnabled ? "secondary" : "primary"}
              className="btn--block"
              disabled={pending}
            >
              {pending ? "Signing in..." : "Sign in"}
            </Button>
          </form>
        </section>
      )}
    </div>
  );
}
