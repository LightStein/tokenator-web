import { apiFetch } from "./client";
import type { CreditBalance, TransactionsResponse } from "@/types";

export async function getBalance(): Promise<CreditBalance> {
  return apiFetch<CreditBalance>("/credits/balance");
}

export async function getTransactions(
  limit = 50,
  offset = 0,
  type: "spend" | "earn" | "all" = "all",
): Promise<TransactionsResponse> {
  const params = new URLSearchParams({
    limit: String(limit),
    offset: String(offset),
    type,
  });
  return apiFetch<TransactionsResponse>(`/credits/transactions?${params}`);
}
