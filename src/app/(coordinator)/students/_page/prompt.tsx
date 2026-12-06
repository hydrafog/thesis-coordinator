import React from "react";
import Link from "next/link";
import { EmptyState } from "@/core/ui/empty-state";

export function ConfigureProfilePrompt() {
  return (
    <main id="main">
      <section className="card">
        <EmptyState
          title="Configure your advisor profile"
          text="Set your research areas and student supervision quota (5–7) to receive thesis requests."
          action={
            <Link className="btn btn--primary" href="/onboarding">
              Configure profile
            </Link>
          }
        />
      </section>
    </main>
  );
}
