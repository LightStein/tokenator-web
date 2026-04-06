import { useCredits } from "@/context/CreditContext";

export function CreditBadge() {
  const { balance, earnRate, isLoaded } = useCredits();

  if (!isLoaded) {
    return (
      <div className="flex items-center gap-2 rounded-lg bg-surface px-3 py-1.5">
        <div className="h-2 w-2 animate-pulse rounded-full bg-gray-500" />
        <span className="text-sm text-gray-400">---</span>
      </div>
    );
  }

  const colorClass =
    balance > 500
      ? "bg-credit-green"
      : balance > 100
        ? "bg-credit-amber"
        : "bg-credit-red";

  const textColorClass =
    balance > 500
      ? "text-credit-green"
      : balance > 100
        ? "text-credit-amber"
        : "text-credit-red";

  return (
    <div className="flex items-center gap-2 rounded-lg bg-surface px-3 py-1.5">
      <div className={`h-2 w-2 rounded-full ${colorClass}`} />
      <span className={`text-sm font-medium ${textColorClass}`}>
        {balance.toLocaleString()}
      </span>
      <span className="text-xs text-gray-500">credits</span>
      {earnRate > 0 && (
        <span className="text-xs text-credit-green">
          +{earnRate.toFixed(1)}/min
        </span>
      )}
    </div>
  );
}
