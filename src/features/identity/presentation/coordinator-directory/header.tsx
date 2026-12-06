"use client";

import Link from "next/link";
import { Icon } from "@/core/ui/icon";
import type { CoordinatorDirectoryState } from "./use-coordinator-directory";

export function ProfileBanner() {
  return (
    <div className="banner">
      <div className="split" style={{ width: "100%" }}>
        <span>
          Add your study group in Profile &amp; settings before sending a topic
          proposal.
        </span>
        <Link className="btn btn--primary btn--sm" href="/onboarding">
          Complete profile
        </Link>
      </div>
    </div>
  );
}

export function DirectoryToolbar({
  directory,
}: {
  directory: CoordinatorDirectoryState;
}) {
  const { filtered, openOnly, setOpenOnly, query, setQuery } = directory;
  return (
    <div className="toolbar">
      <div className="cluster">
        <span className="mono muted">
          {filtered.length} {filtered.length === 1 ? "advisor" : "advisors"}
        </span>
        <button
          className="tab"
          type="button"
          aria-pressed={openOnly}
          onClick={() => setOpenOnly((prev) => !prev)}
        >
          Open spots only
        </button>
      </div>

      <label className="search-field" htmlFor="advisors-search">
        <span className="sr-only">Search advisors</span>
        <Icon name="search-line" small />
        <input
          className="input"
          id="advisors-search"
          type="search"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder="Search name or research area"
        />
      </label>
    </div>
  );
}
