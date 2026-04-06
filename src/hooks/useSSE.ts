import { useEffect, useRef } from "react";
import { connectEventStream } from "@/api/events";
import type { AccountEvent } from "@/types";
import { useAuth } from "@/context/AuthContext";

/**
 * Hook to manage the SSE connection for account events.
 * Automatically connects when authenticated and disconnects on logout.
 */
export function useSSE(onEvent: (event: AccountEvent) => void) {
  const { isAuthenticated } = useAuth();
  const disconnectRef = useRef<(() => void) | null>(null);
  const callbackRef = useRef(onEvent);

  // Keep callback ref up to date
  callbackRef.current = onEvent;

  useEffect(() => {
    if (!isAuthenticated) {
      disconnectRef.current?.();
      disconnectRef.current = null;
      return;
    }

    disconnectRef.current = connectEventStream(
      (event) => callbackRef.current(event),
      (_error) => {
        // Auto-reconnect is handled by EventSource natively.
        // We just log it for debugging.
        console.warn("[SSE] Connection error, EventSource will auto-reconnect");
      },
    );

    return () => {
      disconnectRef.current?.();
      disconnectRef.current = null;
    };
  }, [isAuthenticated]);
}
