"use client";

import React, { useState, useTransition } from "react";
import { AccountStatus, UserRole } from "@prisma/client";
import { Button } from "@/core/ui/button";
import { Dialog, DialogActions } from "@/core/ui/dialog";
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

const ALL_STATUSES: AccountStatus[] = [
  AccountStatus.ACTIVE,
  AccountStatus.INACTIVE,
  AccountStatus.SUSPENDED,
];

export function AccountsManager({ accounts }: AccountsManagerProps) {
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
    startTransition(async () => {
      const result = await adminUpdateAccountAction({
        userId: editing.id,
        status: selectedStatus,
        roles: selectedRoles,
      });
      if (!result.success) {
        setError(result.error);
        return;
      }
      setEditing(null);
    });
  }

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
          <span className="section__count">{accounts.length} registered</span>
        </div>

        <Table>
          <TableHeader>
            <TableRow>
              <TableHead scope="col">User</TableHead>
              <TableHead scope="col">Roles</TableHead>
              <TableHead scope="col">Profile</TableHead>
              <TableHead scope="col">Status</TableHead>
              <TableHead scope="col">Action</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {accounts.map((account) => (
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
              <div className="chips">
                {ALL_ROLES.map((role) => {
                  const active = selectedRoles.includes(role);
                  return (
                    <Button
                      key={role}
                      size="sm"
                      variant={active ? "primary" : "outline"}
                      onClick={() => toggleRole(role)}
                      aria-pressed={active}
                    >
                      {ROLE_LABELS[role]}
                    </Button>
                  );
                })}
              </div>
            </div>

            {error && (
              <p role="alert" className="muted">
                {error}
              </p>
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
