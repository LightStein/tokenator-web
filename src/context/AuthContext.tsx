import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useReducer,
  type ReactNode,
} from "react";
import type { User } from "@/types";
import * as authApi from "@/api/auth";
import { setAccessToken, setOnUnauthorized } from "@/api/client";

// ============================================================
// State
// ============================================================
interface AuthState {
  user: User | null;
  isAuthenticated: boolean;
  isLoading: boolean;
}

type AuthAction =
  | { type: "AUTH_START" }
  | { type: "AUTH_SUCCESS"; user: User }
  | { type: "AUTH_FAILURE" }
  | { type: "LOGOUT" }
  | { type: "UPDATE_BALANCE"; balance: number };

function authReducer(state: AuthState, action: AuthAction): AuthState {
  switch (action.type) {
    case "AUTH_START":
      return { ...state, isLoading: true };
    case "AUTH_SUCCESS":
      return { user: action.user, isAuthenticated: true, isLoading: false };
    case "AUTH_FAILURE":
      return { user: null, isAuthenticated: false, isLoading: false };
    case "LOGOUT":
      return { user: null, isAuthenticated: false, isLoading: false };
    case "UPDATE_BALANCE":
      if (!state.user) return state;
      return { ...state, user: { ...state.user, balance: action.balance } };
    default:
      return state;
  }
}

// ============================================================
// Context
// ============================================================
interface AuthContextValue extends AuthState {
  login: (email: string, password: string) => Promise<void>;
  signup: (
    email: string,
    password: string,
    displayName?: string,
    inviteCode?: string,
  ) => Promise<void>;
  logout: () => Promise<void>;
  updateBalance: (balance: number) => void;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [state, dispatch] = useReducer(authReducer, {
    user: null,
    isAuthenticated: false,
    isLoading: true, // Start loading — we attempt refresh on mount
  });

  // Auto-refresh on mount (check if there's a valid refresh token cookie)
  useEffect(() => {
    let cancelled = false;

    async function tryRefresh() {
      dispatch({ type: "AUTH_START" });
      const token = await authApi.refreshToken();
      if (cancelled) return;

      if (token) {
        // We got a new access token; the refresh endpoint should also return user data
        // For now we make a second call or decode the JWT.
        // Since the refresh endpoint only returns access_token, we'll parse the JWT payload.
        try {
          const user = parseJwtUser(token);
          if (user) {
            dispatch({ type: "AUTH_SUCCESS", user });
            return;
          }
        } catch {
          // Fall through
        }
      }
      dispatch({ type: "AUTH_FAILURE" });
    }

    tryRefresh();
    return () => {
      cancelled = true;
    };
  }, []);

  // Set up the 401 handler for automatic token refresh
  const handleUnauthorized = useCallback(async (): Promise<boolean> => {
    const token = await authApi.refreshToken();
    if (token) {
      try {
        const user = parseJwtUser(token);
        if (user) {
          dispatch({ type: "AUTH_SUCCESS", user });
          return true;
        }
      } catch {
        // Fall through
      }
    }
    dispatch({ type: "LOGOUT" });
    return false;
  }, []);

  useEffect(() => {
    setOnUnauthorized(handleUnauthorized);
  }, [handleUnauthorized]);

  // Set up periodic token refresh (every 14 minutes for a 15-min token)
  useEffect(() => {
    if (!state.isAuthenticated) return;

    const interval = setInterval(
      async () => {
        const token = await authApi.refreshToken();
        if (!token) {
          dispatch({ type: "LOGOUT" });
        }
      },
      14 * 60 * 1000,
    );

    return () => clearInterval(interval);
  }, [state.isAuthenticated]);

  const login = useCallback(async (email: string, password: string) => {
    dispatch({ type: "AUTH_START" });
    try {
      const response = await authApi.login({ email, password });
      dispatch({ type: "AUTH_SUCCESS", user: response.user });
    } catch (err) {
      dispatch({ type: "AUTH_FAILURE" });
      throw err;
    }
  }, []);

  const signup = useCallback(
    async (
      email: string,
      password: string,
      displayName?: string,
      inviteCode?: string,
    ) => {
      dispatch({ type: "AUTH_START" });
      try {
        const response = await authApi.signup({
          email,
          password,
          display_name: displayName,
          invite_code: inviteCode,
        });
        dispatch({ type: "AUTH_SUCCESS", user: response.user });
      } catch (err) {
        dispatch({ type: "AUTH_FAILURE" });
        throw err;
      }
    },
    [],
  );

  const logoutFn = useCallback(async () => {
    await authApi.logout();
    setAccessToken(null);
    dispatch({ type: "LOGOUT" });
  }, []);

  const updateBalance = useCallback((balance: number) => {
    dispatch({ type: "UPDATE_BALANCE", balance });
  }, []);

  return (
    <AuthContext.Provider
      value={{
        ...state,
        login,
        signup,
        logout: logoutFn,
        updateBalance,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used within AuthProvider");
  return ctx;
}

// ============================================================
// JWT Parsing (extract user info from access token payload)
// ============================================================
function parseJwtUser(token: string): User | null {
  try {
    const parts = token.split(".");
    const payload = parts[1];
    if (!payload) return null;
    const decoded = JSON.parse(atob(payload)) as Record<string, unknown>;
    return {
      user_id: decoded.sub as string,
      email: decoded.email as string,
      display_name: (decoded.display_name as string) || (decoded.email as string),
      balance: (decoded.balance as number) || 0,
      created_at: (decoded.created_at as string) || new Date().toISOString(),
    };
  } catch {
    return null;
  }
}
