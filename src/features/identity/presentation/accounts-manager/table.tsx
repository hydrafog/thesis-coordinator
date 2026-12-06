"use client";

import { Button } from "@/core/ui/button";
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
import { ROLE_LABELS } from "../../domain/role";
import type { AccountSummary } from "../../domain/user";
import { accountStatusKey } from "./model";

function ProfileCell({ account }: { account: AccountSummary }) {
  return account.studyGroup ? (
    <span>Group {account.studyGroup}</span>
  ) : account.quota !== null ? (
    <span>
      {account.acceptedCount ?? 0}/{account.quota} supervised
    </span>
  ) : (
    <span className="muted">—</span>
  );
}

function AccountRow({
  account,
  onManage,
}: {
  account: AccountSummary;
  onManage: (account: AccountSummary) => void;
}) {
  return (
    <TableRow>
      <TableCell>
        <Person name={account.name} sub={account.email} />
      </TableCell>
      <TableCell>
        <div className="cluster">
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
        <ProfileCell account={account} />
      </TableCell>
      <TableCell>
        <StatusBadge
          status={account.emailVerified ? "approved" : "pending"}
          label={account.emailVerified ? "Verified" : "Unverified"}
        />
      </TableCell>
      <TableCell>
        <StatusBadge
          status={accountStatusKey(account.status)}
          label={account.status}
        />
      </TableCell>
      <TableCell>
        <Button size="sm" variant="outline" onClick={() => onManage(account)}>
          Manage
        </Button>
      </TableCell>
    </TableRow>
  );
}

export function AccountsTable({
  accounts,
  onManage,
}: {
  accounts: AccountSummary[];
  onManage: (account: AccountSummary) => void;
}) {
  return (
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
        {accounts.map((account) => (
          <AccountRow key={account.id} account={account} onManage={onManage} />
        ))}
      </TableBody>
    </Table>
  );
}
