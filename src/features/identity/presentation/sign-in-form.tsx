"use client";

import React, { useState } from "react";
import { signIn } from "next-auth/react";
import { useRouter } from "next/navigation";
import { Button } from "@/core/ui/button";
import { StatusBadge } from "@/core/ui/status-badge";

export interface SignInFormProps {
  googleEnabled: boolean;
  demoAuthEnabled: boolean;
  allowedDomains: string[];
  callbackUrl?: string;
}

const DEMO_ACCOUNTS = [
  { label: "Student", email: "student@student.univ.edu" },
  { label: "Coordinator", email: "coordinator@univ.edu" },
  { label: "Admin", email: "admin@univ.edu" },
  { label: "President", email: "president@univ.edu" },
] as const;

const DEMO_LOCAL_PASS = "demo123";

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
    <section className="card" aria-labelledby="sign-in-heading">
      <div className="split">
        <div>
          <h1 className="card__title" id="sign-in-heading">
            Thesis Coordinator
          </h1>
          <p className="card__lead">
            Sign in with your university account to manage bachelor thesis
            proposals, supervision, and defenses.
          </p>
        </div>
        <StatusBadge status="submitted" label={allowedDomains.join(", ")} />
      </div>

      {googleEnabled && (
        <div className="section">
          <Button
            variant="primary"
            className="btn--block"
            disabled={pending}
            onClick={handleGoogleSignIn}
          >
            Continue with University Google Account
          </Button>
          <p className="muted">
            Restricted to {allowedDomains.join(", ")} email domains.
          </p>
        </div>
      )}

      {demoAuthEnabled && (
        <form
          className="form-grid"
          onSubmit={handleCredentialsSubmit}
          noValidate
        >
          <div className="section__head">
            <h2 className="section__label">Demonstration account</h2>
            <span className="section__count">Local password sign-in</span>
          </div>

          <div className="field">
            <label className="field__label" htmlFor="signin-email">
              University email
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
            <p role="alert" className="muted">
              {error}
            </p>
          )}

          <div className="cluster">
            <Button
              type="submit"
              variant="primary"
              className="btn--block"
              disabled={pending}
            >
              {pending ? "Signing in..." : "Sign in"}
            </Button>
          </div>

          <div className="section">
            <span className="section__count">Quick-fill seeded accounts</span>
            <div className="chips">
              {DEMO_ACCOUNTS.map((demo) => (
                <Button
                  key={demo.email}
                  size="sm"
                  variant="outline"
                  onClick={() => {
                    setEmail(demo.email);
                    setPassword(DEMO_LOCAL_PASS);
                    setError(null);
                  }}
                >
                  {demo.label}
                </Button>
              ))}
            </div>
          </div>
        </form>
      )}
    </section>
  );
}
