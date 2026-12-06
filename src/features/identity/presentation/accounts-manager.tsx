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
  const advisorCount = accounts.filter((a) =>
    a.roles.includes(UserRole.COORDINATOR),
  ).length;

  return (
    <section className="card">
      <div className="metrics">
        <Metric label="Total accounts" value={accounts.length} />
        <Metric label="Active" value={activeCount} />
        <Metric label="Students" value={studentCount} />
        <Metric label="Advisors" value={advisorCount} />
      </div>
    </section>
  );
}

export function AccountsManager({ accounts }: AccountsManagerProps) {
  const manager = useAccountsManager(accounts);
  const { filteredAccounts } = manager;

  return (
    <div className="stack">
      <AccountMetrics accounts={accounts} />

      <AccountsToolbar
        manager={manager}
        visibleCount={filteredAccounts.length}
        totalCount={accounts.length}
      />

      {filteredAccounts.length === 0 ? (
        <section className="card">
          <EmptyState
            title="No matching accounts"
            text="Try clearing or adjusting your search query, role, or status filter."
          />
        </section>
      ) : (
        <AccountsTable
          accounts={filteredAccounts}
          onManage={manager.openEditor}
        />
      )}

      <AccountEditDialog manager={manager} />
    </div>
  );
}
