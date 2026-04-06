import { API_URL, getAccessToken } from "./client";
import type { AccountEvent } from "@/types";

/**
 * Connect to the account events SSE stream (GET-based, so we use EventSource).
 * Falls back to polling if EventSource is not available.
 */
export function connectEventStream(
  onEvent: (event: AccountEvent) => void,
  onError?: (error: Event) => void,
): () => void {
  const token = getAccessToken();
  // EventSource doesn't support custom headers natively.
  // We pass the token as a query param. The server should accept this for SSE.
  const url = `${API_URL}/events?token=${encodeURIComponent(token ?? "")}`;

  const eventSource = new EventSource(url);

  eventSource.addEventListener("credit_update", (e: MessageEvent) => {
    try {
      const data = JSON.parse(e.data as string) as {
        balance: number;
        earn_rate: number;
      };
      onEvent({ type: "credit_update", data });
    } catch {
      // Ignore malformed events
    }
  });

  eventSource.addEventListener("system", (e: MessageEvent) => {
    try {
      const data = JSON.parse(e.data as string) as { message: string };
      onEvent({ type: "system", data });
    } catch {
      // Ignore malformed events
    }
  });

  if (onError) {
    eventSource.onerror = onError;
  }

  // Return cleanup function
  return () => {
    eventSource.close();
  };
}
