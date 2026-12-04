"use client";

import React, { useMemo, useState, useTransition } from "react";
import { AccountStatus, UserRole } from "@prisma/client";
import { Button } from "@/core/ui/button";
import { Dialog, DialogActions } from "@/core/ui/dialog";
import { EmptyState } from "@/core/ui/empty-state";
import { Metric } from "@/core/ui/metric";
import { Person } from "@/core/ui/person";
import { StatusBadge } from "@/core/ui/status-badge";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/core/ui/table";
import { useToast } from "@/core/ui/toast";
import { adminUpdateAccountAction } from "../actions";
import { ROLE_LABELS } from "../domain/role";
import type { AccountSummary } from "../domain/user";

export interface AccountsManagerProps {
  accounts: AccountSummary[];
}

const ALL_ROLES: UserRole[] = [
  UserRole.STUDENT,
  UserRole.COORDINATOR,
  UserRole.COMMITTEE_MEMBER,
  UserRole.COMMITTEE_PRESIDENT,
  UserRole.SECRETARY,
  UserRole.ADMINISTRATOR,
];

const ROLE_HINTS: Record<UserRole, string> = {
  [UserRole.STUDENT]: "Submits proposals and thesis drafts",
  [UserRole.COORDINATOR]: "Supervises students and reviews drafts",
  [UserRole.COMMITTEE_MEMBER]: "Scores assigned defense candidates",
  [UserRole.COMMITTEE_PRESIDENT]: "Can close grading sessions",
  [UserRole.SECRETARY]: "Verifies dossiers and manages schedules",
  [UserRole.ADMINISTRATOR]: "Full system and account access",
};

const ALL_STATUSES: AccountStatus[] = [
  AccountStatus.ACTIVE,
  AccountStatus.INACTIVE,
  AccountStatus.SUSPENDED,
];

export function AccountsManager({ accounts }: AccountsManagerProps) {
  const { showToast } = useToast();

  const [searchQuery, setSearchQuery] = useState("");
  const [roleFilter, setRoleFilter] = useState<"ALL" | UserRole>("ALL");
  const [statusFilter, setStatusFilter] = useState<"ALL" | AccountStatus>(
    "ALL",
  );
  const [editing, setEditing] = useState<AccountSummary | null>(null);
  const [selectedStatus, setSelectedStatus] = useState<AccountStatus>(
    AccountStatus.ACTIVE,
  );
  const [selectedRoles, setSelectedRoles] = useState<UserRole[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  const activeCount = accounts.filter((a) => a.status === "ACTIVE").length;
  const studentCount = accounts.filter((a) =>
    a.roles.includes(UserRole.STUDENT),
  ).length;
  const coordinatorCount = accounts.filter((a) =>
    a.roles.includes(UserRole.COORDINATOR),
  ).length;

  const filteredAccounts = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    return accounts.filter((account) => {
      if (
        query &&
        !account.name.toLowerCase().includes(query) &&
        !account.email.toLowerCase().includes(query)
      ) {
        return false;
      }
      if (roleFilter !== "ALL" && !account.roles.includes(roleFilter)) {
        return false;
      }
      if (statusFilter !== "ALL" && account.status !== statusFilter) {
        return false;
      }
      return true;
    });
  }, [accounts, searchQuery, roleFilter, statusFilter]);

  function openEditor(account: AccountSummary) {
    setEditing(account);
    setSelectedStatus(account.status);
    setSelectedRoles(account.roles);
    setError(null);
  }

  function toggleRole(role: UserRole) {
    setSelectedRoles((current) =>
      current.includes(role)
        ? current.filter((item) => item !== role)
        : [...current, role],
    );
  }

  function handleSave(event: React.FormEvent) {
    event.preventDefault();
    if (!editing) {
      return;
    }
    setError(null);
    const targetName = editing.name;
    startTransition(async () => {
      const result = await adminUpdateAccountAction({
        userId: editing.id,
        status: selectedStatus,
        roles: selectedRoles,
      });
      if (!result.success) {
        setError(result.error);
        showToast({ message: result.error, tone: "error" });
        return;
      }
      setEditing(null);
      showToast({
        message: `Updated roles and status for ${targetName}.`,
        tone: "success",
      });
    });
  }

  const hasFilters =
    Boolean(searchQuery.trim()) ||
    roleFilter !== "ALL" ||
    statusFilter !== "ALL";

  return (
    <div className="stack">
      <div className="metrics">
        <Metric label="Total accounts" value={accounts.length} />
        <Metric label="Active" value={activeCount} />
        <Metric label="Students" value={studentCount} />
        <Metric label="Coordinators" value={coordinatorCount} />
      </div>

      <section className="card">
        <div className="section__head">
          <h2 className="section__label">University accounts</h2>
          <span className="section__count">
            {filteredAccounts.length} of {accounts.length} registered
          </span>
        </div>

        <div className="cluster">
          <input
            type="search"
            aria-label="Search accounts by name or email"
            placeholder="Search by name or email..."
            className="input input--sm"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
          />

          <select
            aria-label="Filter accounts by role"
            className="select input--sm"
            value={roleFilter}
            onChange={(e) => setRoleFilter(e.target.value as "ALL" | UserRole)}
          >
            <option value="ALL">All roles</option>
            {ALL_ROLES.map((role) => (
              <option key={role} value={role}>
                {ROLE_LABELS[role]}
              </option>
            ))}
          </select>

          <select
            aria-label="Filter accounts by status"
            className="select input--sm"
            value={statusFilter}
            onChange={(e) =>
              setStatusFilter(e.target.value as "ALL" | AccountStatus)
            }
          >
            <option value="ALL">All statuses</option>
            {ALL_STATUSES.map((status) => (
              <option key={status} value={status}>
                {status}
              </option>
            ))}
          </select>

          {hasFilters && (
            <Button
              size="sm"
              variant="ghost"
              onClick={() => {
                setSearchQuery("");
                setRoleFilter("ALL");
                setStatusFilter("ALL");
              }}
            >
              Clear filters
            </Button>
          )}
        </div>

        {filteredAccounts.length === 0 ? (
          <EmptyState
            title="No matching accounts"
            text="Try clearing or adjusting your search query, role, or status filter."
          />
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead scope="col">User</TableHead>
                <TableHead scope="col">Roles</TableHead>
                <TableHead scope="col">Profile</TableHead>
                <TableHead scope="col">Email</TableHead>
                <TableHead scope="col">Status</TableHead>
                <TableHead scope="col">Action</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filteredAccounts.map((account) => (
                <TableRow key={account.id}>
                  <TableCell>
                    <Person name={account.name} sub={account.email} />
                  </TableCell>
                  <TableCell>
                    <div className="chips">
                      {account.roles.map((role) => (
                        <StatusBadge
                          key={role}
                          status="submitted"
                          label={ROLE_LABELS[role]}
                        />
                      ))}
                    </div>
                  </TableCell>
                  <TableCell>
                    {account.studyGroup ? (
                      <span>Group {account.studyGroup}</span>
                    ) : account.quota !== null ? (
                      <span>
                        {account.acceptedCount ?? 0}/{account.quota} supervised
                      </span>
                    ) : (
                      <span className="muted">—</span>
                    )}
                  </TableCell>
                  <TableCell>
                    <StatusBadge
                      status={account.emailVerified ? "approved" : "pending"}
                      label={account.emailVerified ? "Verified" : "Unverified"}
                    />
                  </TableCell>
                  <TableCell>
                    <StatusBadge
                      status={
                        account.status === "ACTIVE"
                          ? "approved"
                          : account.status === "INACTIVE"
                            ? "pending"
                            : "rejected"
                      }
                      label={account.status}
                    />
                  </TableCell>
                  <TableCell>
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => openEditor(account)}
                    >
                      Manage
                    </Button>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
      </section>

      <Dialog
        open={editing !== null}
        onClose={() => setEditing(null)}
        title={editing ? `Manage ${editing.name}` : "Manage account"}
      >
        {editing && (
          <form className="form-grid" onSubmit={handleSave}>
            <div className="field">
              <label className="field__label" htmlFor="account-status">
                Account status
              </label>
              <select
                id="account-status"
                className="select"
                value={selectedStatus}
                onChange={(event) =>
                  setSelectedStatus(event.target.value as AccountStatus)
                }
              >
                {ALL_STATUSES.map((status) => (
                  <option key={status} value={status}>
                    {status}
                  </option>
                ))}
              </select>
            </div>

            <div className="field">
              <span className="field__label">Assigned roles</span>
              <div className="records">
                {ALL_ROLES.map((role) => {
                  const active = selectedRoles.includes(role);
                  const checkboxId = `role-checkbox-${role.toLowerCase()}`;
                  return (
                    <label
                      key={role}
                      htmlFor={checkboxId}
                      className="record"
                      style={{ cursor: "pointer" }}
                    >
                      <div className="record__main">
                        <span className="person__name">
                          {ROLE_LABELS[role]}
                        </span>
                        <span className="person__sub">{ROLE_HINTS[role]}</span>
                      </div>
                      <input
                        id={checkboxId}
                        type="checkbox"
                        checked={active}
                        onChange={() => toggleRole(role)}
                      />
                    </label>
                  );
                })}
              </div>
            </div>

            {error && (
              <div role="alert" className="feedback feedback--error">
                {error}
              </div>
            )}

            <DialogActions>
              <Button variant="ghost" onClick={() => setEditing(null)}>
                Cancel
              </Button>
              <Button type="submit" variant="primary" disabled={isPending}>
                {isPending ? "Saving..." : "Save changes"}
              </Button>
            </DialogActions>
          </form>
        )}
      </Dialog>
    </div>
  );
}
