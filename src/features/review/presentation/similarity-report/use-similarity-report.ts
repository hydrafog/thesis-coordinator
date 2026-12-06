"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useToast } from "@/core/ui/toast";

export function useSimilarityReport() {
  const router = useRouter();
  const { showToast } = useToast();
  const [resolution, setResolution] = useState<"ACCEPTED" | "REJECTED">(
    "ACCEPTED",
  );
  const [notes, setNotes] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function perform(
    work: () => Promise<{ success: boolean; error?: string }>,
    successMessage: string,
  ) {
    setBusy(true);
    setError(null);
    const result = await work();
    setBusy(false);
    if (!result.success) {
      const msg = result.error ?? "The request failed.";
      setError(msg);
      showToast({ tone: "error", message: msg });
      return;
    }
    showToast({ tone: "success", message: successMessage });
    router.refresh();
  }

  return {
    resolution,
    setResolution,
    notes,
    setNotes,
    error,
    busy,
    perform,
  };
}

export type SimilarityPerform = ReturnType<
  typeof useSimilarityReport
>["perform"];
