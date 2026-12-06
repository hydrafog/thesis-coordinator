"use client";

import React, { useState } from "react";
import { signIn } from "next-auth/react";
import { useRouter } from "next/navigation";

async function submitCredentials(ctx: {
  email: string;
  password: string;
  callbackUrl: string;
  router: { push: (href: string) => void; refresh: () => void };
  setError: (message: string | null) => void;
  setPending: (pending: boolean) => void;
}) {
  const { email, password, callbackUrl, router, setError, setPending } = ctx;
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

export function useSignInForm(callbackUrl: string) {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  async function handleCredentialsSubmit(event: React.FormEvent) {
    event.preventDefault();
    await submitCredentials({
      email,
      password,
      callbackUrl,
      router,
      setError,
      setPending,
    });
  }

  async function handleGoogleSignIn() {
    setError(null);
    setPending(true);
    await signIn("google", { callbackUrl });
  }

  return {
    email,
    setEmail,
    password,
    setPassword,
    error,
    setError,
    pending,
    handleCredentialsSubmit,
    handleGoogleSignIn,
  };
}

export type SignInFormState = ReturnType<typeof useSignInForm>;
