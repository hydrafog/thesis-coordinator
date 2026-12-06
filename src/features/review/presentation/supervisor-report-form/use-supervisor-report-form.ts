"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { useToast } from "@/core/ui/toast";

export function useSupervisorReportForm(maxBytes: number) {
  const router = useRouter();
  const { showToast } = useToast();
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const data = new FormData(form);
    const file = data.get("file");
    if (!(file instanceof File) || file.size === 0) {
      setError("Choose the report PDF.");
      return;
    }
    if (file.size > maxBytes) {
      setError(
        `Files larger than ${Math.floor(maxBytes / 1_048_576)} MB are not accepted.`,
      );
      return;
    }
    setError(null);
    setBusy(true);
    try {
      const response = await fetch("/api/supervisor-reports", {
        method: "POST",
        body: data,
      });
      if (!response.ok) {
        const body = (await response.json().catch(() => null)) as {
          error?: string;
        } | null;
        setError(body?.error ?? "The upload failed.");
        return;
      }
      form.reset();
      showToast({
        tone: "success",
        message: "Coordinator report submitted.",
      });
      router.refresh();
    } finally {
      setBusy(false);
    }
  }

  return { error, busy, handleSubmit };
}
