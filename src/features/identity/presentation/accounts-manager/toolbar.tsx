"use client";

import { AccountStatus, UserRole } from "@prisma/client";
import { Button } from "@/core/ui/button";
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
      className="select input--sm"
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
      className="select input--sm"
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
}: {
  manager: AccountsManagerState;
}) {
  return (
    <div className="cluster">
      <input
        type="search"
        aria-label="Search accounts by name or email"
        placeholder="Search by name or email..."
        className="input input--sm"
        value={manager.searchQuery}
        onChange={(e) => manager.setSearchQuery(e.target.value)}
      />

      <RoleFilter value={manager.roleFilter} onChange={manager.setRoleFilter} />

      <StatusFilter
        value={manager.statusFilter}
        onChange={manager.setStatusFilter}
      />

      {manager.hasFilters && (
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
      )}
    </div>
  );
}
