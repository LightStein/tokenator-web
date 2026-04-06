import { useCallback, useRef, useState } from "react";
import type { ChatUsage, SSEEvent, StreamingState, UIMessage } from "@/types";
import { streamChat } from "@/api/chat";
import { useCredits } from "@/context/CreditContext";

function generateId(): string {
  return `msg_${Date.now()}_${Math.random().toString(36).slice(2, 9)}`;
}

export function useChat(model: string) {
  const [messages, setMessages] = useState<UIMessage[]>([]);
  const [streamingState, setStreamingState] = useState<StreamingState>("idle");
  const [sessionId, setSessionId] = useState<string | null>(null);
  const { refreshBalance } = useCredits();

  const abortRef = useRef<AbortController | null>(null);
  const tokenBufferRef = useRef("");
  const rafRef = useRef<number | null>(null);
  const assistantIdRef = useRef<string>("");

  // Batch token flushes to state via requestAnimationFrame for smooth 60fps rendering
  const scheduleFlush = useCallback(() => {
    if (rafRef.current === null) {
      rafRef.current = requestAnimationFrame(() => {
        rafRef.current = null;
        const chunk = tokenBufferRef.current;
        if (!chunk) return;
        tokenBufferRef.current = "";

        setMessages((prev) =>
          prev.map((msg) =>
            msg.id === assistantIdRef.current
              ? { ...msg, content: msg.content + chunk }
              : msg,
          ),
        );
      });
    }
  }, []);

  const handleSSEEvent = useCallback(
    (event: SSEEvent) => {
      switch (event.type) {
        case "token":
          setStreamingState("streaming");
          tokenBufferRef.current += event.data.t;
          scheduleFlush();
          break;

        case "usage":
          setMessages((prev) =>
            prev.map((msg) =>
              msg.id === assistantIdRef.current
                ? { ...msg, usage: event.data as ChatUsage }
                : msg,
            ),
          );
          break;

        case "done":
          // Handled in the main loop after generator completes
          break;

        case "error":
          setMessages((prev) =>
            prev.map((msg) =>
              msg.id === assistantIdRef.current
                ? {
                    ...msg,
                    isStreaming: false,
                    error: {
                      code: event.data.code,
                      message: event.data.message,
                    },
                  }
                : msg,
            ),
          );
          setStreamingState("idle");
          break;
      }
    },
    [scheduleFlush],
  );

  const send = useCallback(
    async (content: string) => {
      if (streamingState !== "idle" || !content.trim()) return;

      // Create user message
      const userMsg: UIMessage = {
        id: generateId(),
        role: "user",
        content: content.trim(),
        timestamp: Date.now(),
      };

      // Create assistant placeholder
      const assistantMsg: UIMessage = {
        id: generateId(),
        role: "assistant",
        content: "",
        timestamp: Date.now(),
        isStreaming: true,
      };
      assistantIdRef.current = assistantMsg.id;

      setMessages((prev) => [...prev, userMsg, assistantMsg]);
      setStreamingState("waiting");

      // Build message history for API
      const apiMessages = [...messages, userMsg].map((m) => ({
        role: m.role,
        content: m.content,
      }));

      const abort = new AbortController();
      abortRef.current = abort;
      tokenBufferRef.current = "";

      try {
        const generator = streamChat(
          { model, messages: apiMessages, stream: true },
          abort.signal,
        );

        for await (const event of generator) {
          handleSSEEvent(event);
        }

        // Stream completed normally — final flush
        if (rafRef.current !== null) {
          cancelAnimationFrame(rafRef.current);
          rafRef.current = null;
        }
        // Flush remaining tokens
        const remaining = tokenBufferRef.current;
        tokenBufferRef.current = "";
        if (remaining) {
          setMessages((prev) =>
            prev.map((msg) =>
              msg.id === assistantIdRef.current
                ? {
                    ...msg,
                    content: msg.content + remaining,
                    isStreaming: false,
                  }
                : msg,
            ),
          );
        } else {
          setMessages((prev) =>
            prev.map((msg) =>
              msg.id === assistantIdRef.current
                ? { ...msg, isStreaming: false }
                : msg,
            ),
          );
        }

        setStreamingState("idle");
        refreshBalance();
      } catch (err: unknown) {
        // Cancel any pending animation frame
        if (rafRef.current !== null) {
          cancelAnimationFrame(rafRef.current);
          rafRef.current = null;
        }

        // Flush remaining tokens
        const remaining = tokenBufferRef.current;
        tokenBufferRef.current = "";

        const isAborted =
          err instanceof DOMException && err.name === "AbortError";

        setMessages((prev) =>
          prev.map((msg) => {
            if (msg.id !== assistantIdRef.current) return msg;
            return {
              ...msg,
              content: msg.content + remaining,
              isStreaming: false,
              error: isAborted
                ? undefined
                : {
                    code: (err as { code?: string }).code ?? "STREAM_ERROR",
                    message:
                      (err as { message?: string }).message ??
                      "Stream interrupted",
                  },
            };
          }),
        );

        setStreamingState("idle");
        refreshBalance();
      } finally {
        abortRef.current = null;
      }
    },
    [messages, model, streamingState, handleSSEEvent, refreshBalance],
  );

  const stop = useCallback(() => {
    abortRef.current?.abort();
    setStreamingState("idle");
    if (sessionId) {
      // Fire and forget — the server will handle cleanup
      import("@/api/chat").then((mod) => mod.cancelChat(sessionId));
    }
  }, [sessionId]);

  const clearChat = useCallback(() => {
    if (streamingState !== "idle") {
      abortRef.current?.abort();
    }
    setMessages([]);
    setStreamingState("idle");
    setSessionId(null);
  }, [streamingState]);

  return {
    messages,
    streamingState,
    send,
    stop,
    clearChat,
    sessionId,
    setSessionId,
  };
}
