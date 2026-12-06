"use client";

import { UserRole } from "@prisma/client";
import { EmptyState } from "@/core/ui/empty-state";
import { Metric } from "@/core/ui/metric";
import type { AccountSummary } from "../domain/user";
import { AccountEditDialog } from "./accounts-manager/edit-dialog";
import { AccountsTable } from "./accounts-manager/table";
import { AccountsToolbar } from "./accounts-manager/toolbar";
import { useAccountsManager } from "./accounts-manager/use-accounts-manager";

export interface AccountsManagerProps {
  accounts: AccountSummary[];
}

function AccountMetrics({ accounts }: { accounts: AccountSummary[] }) {
  const activeCount = accounts.filter((a) => a.status === "ACTIVE").length;
  const studentCount = accounts.filter((a) =>
    a.roles.includes(UserRole.STUDENT),
  ).length;
  const coordinatorCount = accounts.filter((a) =>
    a.roles.includes(UserRole.COORDINATOR),
  ).length;

  return (
    <div className="metrics">
      <Metric label="Total accounts" value={accounts.length} />
      <Metric label="Active" value={activeCount} />
      <Metric label="Students" value={studentCount} />
      <Metric label="Coordinators" value={coordinatorCount} />
    </div>
  );
}

export function AccountsManager({ accounts }: AccountsManagerProps) {
  const manager = useAccountsManager(accounts);
  const { filteredAccounts } = manager;

  return (
    <div className="stack">
      <AccountMetrics accounts={accounts} />

      <section className="card">
        <div className="section__head">
          <span className="section__count">
            {filteredAccounts.length} of {accounts.length} registered
          </span>
        </div>

        <AccountsToolbar manager={manager} />

        {filteredAccounts.length === 0 ? (
          <EmptyState
            title="No matching accounts"
            text="Try clearing or adjusting your search query, role, or status filter."
          />
        ) : (
          <AccountsTable
            accounts={filteredAccounts}
            onManage={manager.openEditor}
          />
        )}
      </section>

      <AccountEditDialog manager={manager} />
    </div>
  );
}
