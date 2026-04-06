import { useCallback, useEffect, useState } from "react";
import { useNavigate } from "react-router";
import { useCredits } from "@/context/CreditContext";
import { getTransactions } from "@/api/credits";
import type { Transaction, TransactionType } from "@/types";

const PAGE_SIZE = 20;

const TYPE_LABELS: Record<TransactionType, string> = {
  spend: "Spend",
  earn: "Earn",
  escrow_hold: "Escrow Hold",
  escrow_refund: "Refund",
  starter_grant: "Starter Grant",
};

const TYPE_COLORS: Record<TransactionType, string> = {
  spend: "text-credit-red",
  earn: "text-credit-green",
  escrow_hold: "text-credit-amber",
  escrow_refund: "text-credit-green",
  starter_grant: "text-credit-green",
};

export function CreditDashboardPage() {
  const navigate = useNavigate();
  const { balance, held, available, earnRate, isLoaded } = useCredits();
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [total, setTotal] = useState(0);
  const [offset, setOffset] = useState(0);
  const [filter, setFilter] = useState<"all" | "spend" | "earn">("all");
  const [isLoadingTxns, setIsLoadingTxns] = useState(true);

  const fetchTransactions = useCallback(async () => {
    setIsLoadingTxns(true);
    try {
      const data = await getTransactions(PAGE_SIZE, offset, filter);
      setTransactions(data.transactions);
      setTotal(data.total);
    } catch {
      // Silently fail
    } finally {
      setIsLoadingTxns(false);
    }
  }, [offset, filter]);

  useEffect(() => {
    fetchTransactions();
  }, [fetchTransactions]);

  const totalPages = Math.ceil(total / PAGE_SIZE);
  const currentPage = Math.floor(offset / PAGE_SIZE) + 1;

  return (
    <div className="flex min-h-screen flex-col bg-[#0a0a0a]">
      {/* Header */}
      <header className="flex h-14 shrink-0 items-center justify-between border-b border-border px-4">
        <div className="flex items-center gap-3">
          <button
            onClick={() => navigate("/")}
            className="flex items-center gap-2 rounded-lg px-3 py-1.5 text-sm text-gray-400 transition-colors hover:bg-surface hover:text-gray-200"
          >
            <svg
              xmlns="http://www.w3.org/2000/svg"
              width="14"
              height="14"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <path d="m15 18-6-6 6-6" />
            </svg>
            Back to Chat
          </button>
        </div>
        <h1 className="text-sm font-semibold text-gray-200">
          Credit Dashboard
        </h1>
        <div className="w-24" /> {/* Spacer for centering */}
      </header>

      {/* Content */}
      <main className="flex-1 overflow-y-auto px-4 py-6">
        <div className="mx-auto max-w-3xl">
          {/* Balance cards */}
          <div className="mb-8 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <BalanceCard
              label="Total Balance"
              value={isLoaded ? balance.toLocaleString() : "---"}
              color="text-gray-100"
            />
            <BalanceCard
              label="Available"
              value={isLoaded ? available.toLocaleString() : "---"}
              color={
                available > 500
                  ? "text-credit-green"
                  : available > 100
                    ? "text-credit-amber"
                    : "text-credit-red"
              }
            />
            <BalanceCard
              label="In Escrow"
              value={isLoaded ? held.toLocaleString() : "---"}
              color="text-credit-amber"
            />
            <BalanceCard
              label="Earn Rate"
              value={
                isLoaded
                  ? earnRate > 0
                    ? `+${earnRate.toFixed(1)}/min`
                    : "0/min"
                  : "---"
              }
              color={earnRate > 0 ? "text-credit-green" : "text-gray-500"}
              subtitle={
                earnRate === 0 ? "Run a Worker to earn" : "From worker node"
              }
            />
          </div>

          {/* Transaction history */}
          <div className="rounded-xl border border-border bg-surface">
            {/* Table header */}
            <div className="flex items-center justify-between border-b border-border px-6 py-4">
              <h2 className="text-sm font-semibold text-gray-200">
                Transaction History
              </h2>
              <div className="flex gap-1 rounded-lg bg-[#0a0a0a] p-1">
                {(["all", "spend", "earn"] as const).map((f) => (
                  <button
                    key={f}
                    onClick={() => {
                      setFilter(f);
                      setOffset(0);
                    }}
                    className={`rounded-md px-3 py-1 text-xs font-medium transition-colors ${
                      filter === f
                        ? "bg-surface-active text-gray-200"
                        : "text-gray-500 hover:text-gray-300"
                    }`}
                  >
                    {f.charAt(0).toUpperCase() + f.slice(1)}
                  </button>
                ))}
              </div>
            </div>

            {/* Table */}
            {isLoadingTxns ? (
              <div className="flex items-center justify-center py-12">
                <div className="text-sm text-gray-500">
                  Loading transactions...
                </div>
              </div>
            ) : transactions.length === 0 ? (
              <div className="flex items-center justify-center py-12">
                <div className="text-sm text-gray-500">
                  No transactions yet
                </div>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead>
                    <tr className="border-b border-border text-left">
                      <th className="px-6 py-3 text-xs font-medium text-gray-500">
                        Type
                      </th>
                      <th className="px-6 py-3 text-xs font-medium text-gray-500">
                        Description
                      </th>
                      <th className="px-6 py-3 text-right text-xs font-medium text-gray-500">
                        Amount
                      </th>
                      <th className="px-6 py-3 text-right text-xs font-medium text-gray-500">
                        Date
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {transactions.map((txn) => (
                      <tr
                        key={txn.txn_id}
                        className="border-b border-border/50 transition-colors hover:bg-surface-hover"
                      >
                        <td className="px-6 py-3">
                          <span
                            className={`inline-block rounded-full px-2 py-0.5 text-xs font-medium ${TYPE_COLORS[txn.type]} bg-current/10`}
                          >
                            {TYPE_LABELS[txn.type]}
                          </span>
                        </td>
                        <td className="max-w-xs truncate px-6 py-3 text-sm text-gray-300">
                          {txn.description}
                        </td>
                        <td
                          className={`px-6 py-3 text-right text-sm font-medium ${
                            txn.amount >= 0
                              ? "text-credit-green"
                              : "text-credit-red"
                          }`}
                        >
                          {txn.amount >= 0 ? "+" : ""}
                          {txn.amount.toLocaleString()}
                        </td>
                        <td className="whitespace-nowrap px-6 py-3 text-right text-xs text-gray-500">
                          {formatDate(txn.created_at)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}

            {/* Pagination */}
            {totalPages > 1 && (
              <div className="flex items-center justify-between border-t border-border px-6 py-3">
                <span className="text-xs text-gray-500">
                  {total} total transactions
                </span>
                <div className="flex items-center gap-2">
                  <button
                    onClick={() => setOffset(Math.max(0, offset - PAGE_SIZE))}
                    disabled={offset === 0}
                    className="rounded-md px-3 py-1 text-xs text-gray-400 transition-colors hover:bg-surface-hover disabled:opacity-30"
                  >
                    Previous
                  </button>
                  <span className="text-xs text-gray-500">
                    {currentPage} / {totalPages}
                  </span>
                  <button
                    onClick={() =>
                      setOffset(
                        Math.min((totalPages - 1) * PAGE_SIZE, offset + PAGE_SIZE),
                      )
                    }
                    disabled={currentPage >= totalPages}
                    className="rounded-md px-3 py-1 text-xs text-gray-400 transition-colors hover:bg-surface-hover disabled:opacity-30"
                  >
                    Next
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </main>
    </div>
  );
}

function BalanceCard({
  label,
  value,
  color,
  subtitle,
}: {
  label: string;
  value: string;
  color: string;
  subtitle?: string;
}) {
  return (
    <div className="rounded-xl border border-border bg-surface px-5 py-4">
      <div className="mb-1 text-xs text-gray-500">{label}</div>
      <div className={`text-2xl font-semibold ${color}`}>{value}</div>
      {subtitle && (
        <div className="mt-1 text-xs text-gray-600">{subtitle}</div>
      )}
    </div>
  );
}

function formatDate(iso: string): string {
  const date = new Date(iso);
  const now = new Date();
  const diffMs = now.getTime() - date.getTime();
  const diffMins = Math.floor(diffMs / 60000);
  const diffHours = Math.floor(diffMs / 3600000);
  const diffDays = Math.floor(diffMs / 86400000);

  if (diffMins < 1) return "just now";
  if (diffMins < 60) return `${diffMins}m ago`;
  if (diffHours < 24) return `${diffHours}h ago`;
  if (diffDays < 7) return `${diffDays}d ago`;
  return date.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: date.getFullYear() !== now.getFullYear() ? "numeric" : undefined,
  });
}
