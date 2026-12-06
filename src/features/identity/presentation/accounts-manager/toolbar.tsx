"use client";

import { AccountStatus, UserRole } from "@prisma/client";
import { Button } from "@/core/ui/button";
import { Icon } from "@/core/ui/icon";
import { ROLE_LABELS } from "../../domain/role";
import { ALL_ROLES, ALL_STATUSES } from "./model";
import type { AccountsManagerState } from "./use-accounts-manager";

function RoleFilter({
  value,
  onChange,
}: {
  value: "ALL" | UserRole;
  onChange: (value: "ALL" | UserRole) => void;
}) {
  return (
    <select
      aria-label="Filter accounts by role"
      className="select select--inline"
      value={value}
      onChange={(e) => onChange(e.target.value as "ALL" | UserRole)}
    >
      <option value="ALL">All roles</option>
      {ALL_ROLES.map((role) => (
        <option key={role} value={role}>
          {ROLE_LABELS[role]}
        </option>
      ))}
    </select>
  );
}

function StatusFilter({
  value,
  onChange,
}: {
  value: "ALL" | AccountStatus;
  onChange: (value: "ALL" | AccountStatus) => void;
}) {
  return (
    <select
      aria-label="Filter accounts by status"
      className="select select--inline"
      value={value}
      onChange={(e) => onChange(e.target.value as "ALL" | AccountStatus)}
    >
      <option value="ALL">All statuses</option>
      {ALL_STATUSES.map((status) => (
        <option key={status} value={status}>
          {status}
        </option>
      ))}
    </select>
  );
}

export function AccountsToolbar({
  manager,
  visibleCount,
  totalCount,
}: {
  manager: AccountsManagerState;
  visibleCount: number;
  totalCount: number;
}) {
  return (
    <div className="toolbar">
      <div className="cluster">
        <span className="mono muted">
          {visibleCount} of {totalCount} accounts
        </span>
        <RoleFilter
          value={manager.roleFilter}
          onChange={manager.setRoleFilter}
        />
        <StatusFilter
          value={manager.statusFilter}
          onChange={manager.setStatusFilter}
        />
        {manager.hasFilters ? (
          <Button
            size="sm"
            variant="ghost"
            onClick={() => {
              manager.setSearchQuery("");
              manager.setRoleFilter("ALL");
              manager.setStatusFilter("ALL");
            }}
          >
            Clear filters
          </Button>
        ) : null}
      </div>

      <label className="search-field" htmlFor="accounts-search">
        <span className="sr-only">Search accounts by name or email</span>
        <Icon name="search-line" small />
        <input
          id="accounts-search"
          type="search"
          placeholder="Search name or email"
          className="input"
          value={manager.searchQuery}
          onChange={(e) => manager.setSearchQuery(e.target.value)}
        />
      </label>
    </div>
  );
}
