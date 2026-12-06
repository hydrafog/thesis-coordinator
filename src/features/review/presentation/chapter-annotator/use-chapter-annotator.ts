"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { useToast } from "@/core/ui/toast";
import { createReviewAction } from "../../actions";
import type { REVIEW_DECISIONS } from "../../domain/review";

type ReviewDecision = (typeof REVIEW_DECISIONS)[number];

export interface AnnotationDraft {
  key: number;
  chapter: string;
  page: string;
  quote: string;
  comment: string;
}

interface ReviewDraft {
  version: number;
  decision: ReviewDecision;
  comments: string;
  annotations: AnnotationDraft[];
}

function toReviewInput(draft: ReviewDraft) {
  const { version, decision, comments, annotations } = draft;
  return {
    version,
    decision,
    comments: comments.trim() === "" ? null : comments,
    annotations: annotations.map((entry) => ({
      chapter: entry.chapter,
      page: entry.page.trim() === "" ? null : Number(entry.page),
      quote: entry.quote.trim() === "" ? null : entry.quote,
      comment: entry.comment,
    })),
  };
}

function useAnnotationDrafts() {
  const [annotations, setAnnotations] = useState<AnnotationDraft[]>([]);
  const [nextKey, setNextKey] = useState(1);

  function updateAnnotation(key: number, patch: Partial<AnnotationDraft>) {
    setAnnotations((current) =>
      current.map((entry) =>
        entry.key === key ? { ...entry, ...patch } : entry,
      ),
    );
  }

  function addAnnotation() {
    setAnnotations((current) => [
      ...current,
      { key: nextKey, chapter: "", page: "", quote: "", comment: "" },
    ]);
    setNextKey((current) => current + 1);
  }

  function removeAnnotation(key: number) {
    setAnnotations((current) => current.filter((item) => item.key !== key));
  }

  return {
    annotations,
    setAnnotations,
    updateAnnotation,
    addAnnotation,
    removeAnnotation,
  };
}

export function useChapterAnnotator(submissionId: string, version: number) {
  const router = useRouter();
  const { showToast } = useToast();
  const [decision, setDecision] = useState<ReviewDecision>("CHANGES_REQUESTED");
  const [comments, setComments] = useState("");
  const drafts = useAnnotationDrafts();
  const { annotations, setAnnotations } = drafts;
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setError(null);
    const result = await createReviewAction(
      submissionId,
      toReviewInput({ version, decision, comments, annotations }),
    );
    setBusy(false);
    if (!result.success) {
      setError(result.error);
      showToast({ tone: "error", message: result.error });
      return;
    }
    setComments("");
    setAnnotations([]);
    showToast({
      tone: "success",
      message: `Review saved for version ${version}.`,
    });
    router.refresh();
  }

  return {
    decision,
    setDecision,
    comments,
    setComments,
    annotations,
    updateAnnotation: drafts.updateAnnotation,
    addAnnotation: drafts.addAnnotation,
    removeAnnotation: drafts.removeAnnotation,
    error,
    busy,
    handleSubmit,
  };
}
