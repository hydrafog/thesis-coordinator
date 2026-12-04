"use client";

import React from "react";
import { Button } from "./button";

export function RouteLoadingSkeleton() {
  return (
    <main className="workspace" id="main" aria-busy="true" aria-live="polite">
      <div className="workspace__main stack">
        <section className="card stack">
          <div className="skeleton skeleton--title" />
          <div className="skeleton skeleton--line" />
          <div className="skeleton skeleton--block" />
        </section>
        <section className="card stack">
          <div className="skeleton skeleton--title" />
          <div className="skeleton skeleton--block" />
        </section>
      </div>
      <aside className="workspace__rail stack">
        <section className="card stack">
          <div className="skeleton skeleton--line" />
          <div className="skeleton skeleton--block" />
        </section>
      </aside>
    </main>
  );
}

export function RouteErrorView({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <main id="main" className="card error-page" role="alert">
      <h2 className="card__title">Something went wrong</h2>
      <p className="muted">
        {error.message ||
          "An unexpected error occurred while loading this page."}
      </p>
      <div className="cluster">
        <Button variant="primary" onClick={reset}>
          Try again
        </Button>
      </div>
    </main>
  );
}
