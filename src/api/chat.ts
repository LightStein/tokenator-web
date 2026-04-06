import { apiStreamFetch, apiFetch } from "./client";
import type { ChatRequest, ChatUsage, CostEstimate, SSEEvent } from "@/types";

/**
 * POST-based SSE streaming for chat completions.
 * Uses fetch + ReadableStream (not EventSource, since it's a POST).
 */
export async function* streamChat(
  request: ChatRequest,
  signal?: AbortSignal,
): AsyncGenerator<SSEEvent> {
  const response = await apiStreamFetch("/chat/completions", {
    method: "POST",
    body: JSON.stringify({ ...request, stream: true }),
    signal,
  });

  const reader = response.body?.getReader();
  if (!reader) {
    throw new Error("No readable stream in response");
  }

  const decoder = new TextDecoder();
  let buffer = "";

  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;

      buffer += decoder.decode(value, { stream: true });

      // Split on double newlines (SSE event boundary)
      const parts = buffer.split("\n\n");
      // Keep the last incomplete part in the buffer
      buffer = parts.pop() ?? "";

      for (const part of parts) {
        const event = parseSSEEvent(part);
        if (event) {
          yield event;
        }
      }
    }

    // Process any remaining data in buffer
    if (buffer.trim()) {
      const event = parseSSEEvent(buffer);
      if (event) {
        yield event;
      }
    }
  } finally {
    reader.releaseLock();
  }
}

function parseSSEEvent(raw: string): SSEEvent | null {
  let eventType = "";
  let data = "";

  for (const line of raw.split("\n")) {
    if (line.startsWith("event: ")) {
      eventType = line.slice(7).trim();
    } else if (line.startsWith("data: ")) {
      data = line.slice(6);
    } else if (line.startsWith("data:")) {
      data = line.slice(5);
    }
  }

  if (!eventType || !data) return null;

  try {
    const parsed = JSON.parse(data) as unknown;

    switch (eventType) {
      case "token":
        return { type: "token", data: parsed as { t: string } };
      case "usage":
        return { type: "usage", data: parsed as ChatUsage };
      case "done":
        return { type: "done", data: {} as Record<string, never> };
      case "error":
        return {
          type: "error",
          data: parsed as { code: string; message: string },
        };
      default:
        return null;
    }
  } catch {
    return null;
  }
}

/**
 * Cancel an active inference session.
 */
export async function cancelChat(
  sessionId: string,
): Promise<{ credits_used: number; tokens_generated: number }> {
  return apiFetch(`/chat/completions/${sessionId}`, { method: "DELETE" });
}

/**
 * Estimate the credit cost before sending a message.
 */
export async function estimateCost(
  model: string,
  promptLength: number,
  maxTokens: number,
): Promise<CostEstimate> {
  return apiFetch<CostEstimate>("/chat/estimate", {
    method: "POST",
    body: JSON.stringify({
      model,
      prompt_length: promptLength,
      max_tokens: maxTokens,
    }),
  });
}
