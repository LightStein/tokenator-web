import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useReducer,
  useRef,
  type ReactNode,
} from "react";
import type { CreditBalance } from "@/types";
import { getBalance } from "@/api/credits";
import { connectEventStream } from "@/api/events";
import { useAuth } from "./AuthContext";

// ============================================================
// State
// ============================================================
interface CreditState {
  balance: number;
  held: number;
  available: number;
  earnRate: number;
  isLoaded: boolean;
}

type CreditAction =
  | { type: "SET_BALANCE"; data: CreditBalance }
  | { type: "UPDATE_FROM_SSE"; balance: number; earnRate: number }
  | { type: "DEDUCT"; amount: number }
  | { type: "RESET" };

function creditReducer(state: CreditState, action: CreditAction): CreditState {
  switch (action.type) {
    case "SET_BALANCE":
      return {
        balance: action.data.balance,
        held: action.data.held,
        available: action.data.available,
        earnRate: action.data.earn_rate,
        isLoaded: true,
      };
    case "UPDATE_FROM_SSE":
      return {
        ...state,
        balance: action.balance,
        available: action.balance - state.held,
        earnRate: action.earnRate,
      };
    case "DEDUCT":
      return {
        ...state,
        balance: Math.max(0, state.balance - action.amount),
        available: Math.max(0, state.available - action.amount),
      };
    case "RESET":
      return { balance: 0, held: 0, available: 0, earnRate: 0, isLoaded: false };
    default:
      return state;
  }
}

// ============================================================
// Context
// ============================================================
interface CreditContextValue extends CreditState {
  refreshBalance: () => Promise<void>;
  deductCredits: (amount: number) => void;
}

const CreditContext = createContext<CreditContextValue | null>(null);

export function CreditProvider({ children }: { children: ReactNode }) {
  const { isAuthenticated, updateBalance } = useAuth();
  const [state, dispatch] = useReducer(creditReducer, {
    balance: 0,
    held: 0,
    available: 0,
    earnRate: 0,
    isLoaded: false,
  });

  const disconnectRef = useRef<(() => void) | null>(null);

  const refreshBalance = useCallback(async () => {
    try {
      const data = await getBalance();
      dispatch({ type: "SET_BALANCE", data });
      updateBalance(data.balance);
    } catch {
      // Silently fail — we'll retry on next SSE event
    }
  }, [updateBalance]);

  // Fetch balance on auth
  useEffect(() => {
    if (isAuthenticated) {
      refreshBalance();
    } else {
      dispatch({ type: "RESET" });
    }
  }, [isAuthenticated, refreshBalance]);

  // Connect to SSE for real-time credit updates
  useEffect(() => {
    if (!isAuthenticated) return;

    disconnectRef.current = connectEventStream(
      (event) => {
        if (event.type === "credit_update") {
          dispatch({
            type: "UPDATE_FROM_SSE",
            balance: event.data.balance,
            earnRate: event.data.earn_rate,
          });
          updateBalance(event.data.balance);
        }
      },
      () => {
        // On SSE error, refresh balance via REST as fallback
        refreshBalance();
      },
    );

    return () => {
      disconnectRef.current?.();
      disconnectRef.current = null;
    };
  }, [isAuthenticated, refreshBalance, updateBalance]);

  const deductCredits = useCallback((amount: number) => {
    dispatch({ type: "DEDUCT", amount });
  }, []);

  return (
    <CreditContext.Provider value={{ ...state, refreshBalance, deductCredits }}>
      {children}
    </CreditContext.Provider>
  );
}

export function useCredits(): CreditContextValue {
  const ctx = useContext(CreditContext);
  if (!ctx) throw new Error("useCredits must be used within CreditProvider");
  return ctx;
}
