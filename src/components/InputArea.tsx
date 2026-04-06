import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type KeyboardEvent,
} from "react";
import type { CostEstimate, StreamingState } from "@/types";
import { estimateCost } from "@/api/chat";
import { useCredits } from "@/context/CreditContext";

interface InputAreaProps {
  onSend: (content: string) => void;
  onStop: () => void;
  streamingState: StreamingState;
  model: string;
}

export function InputArea({
  onSend,
  onStop,
  streamingState,
  model,
}: InputAreaProps) {
  const [input, setInput] = useState("");
  const [estimate, setEstimate] = useState<CostEstimate | null>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const estimateTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const { available } = useCredits();

  const isDisabled = streamingState !== "idle";
  const isOutOfCredits = available <= 0;

  // Focus textarea on mount and when streaming finishes
  useEffect(() => {
    if (!isDisabled) {
      textareaRef.current?.focus();
    }
  }, [isDisabled]);

  // Debounced cost estimation
  useEffect(() => {
    if (estimateTimerRef.current) {
      clearTimeout(estimateTimerRef.current);
    }

    if (!input.trim() || !model) {
      setEstimate(null);
      return;
    }

    estimateTimerRef.current = setTimeout(async () => {
      try {
        // Rough token count estimate (1 token ~ 4 chars)
        const promptLength = Math.ceil(input.length / 4);
        const result = await estimateCost(model, promptLength, 2048);
        setEstimate(result);
      } catch {
        setEstimate(null);
      }
    }, 500);

    return () => {
      if (estimateTimerRef.current) {
        clearTimeout(estimateTimerRef.current);
      }
    };
  }, [input, model]);

  const handleSend = useCallback(() => {
    if (!input.trim() || isDisabled || isOutOfCredits) return;
    onSend(input);
    setInput("");
    setEstimate(null);
  }, [input, isDisabled, isOutOfCredits, onSend]);

  const handleKeyDown = useCallback(
    (e: KeyboardEvent<HTMLTextAreaElement>) => {
      if (e.key === "Enter" && !e.shiftKey) {
        e.preventDefault();
        handleSend();
      }
    },
    [handleSend],
  );

  return (
    <div className="border-t border-border bg-[#0a0a0a] px-4 pb-4 pt-3">
      <div className="mx-auto max-w-3xl">
        {/* Out of credits warning */}
        {isOutOfCredits && (
          <div className="mb-3 rounded-lg border border-credit-red/30 bg-credit-red/10 px-4 py-2 text-sm text-credit-red">
            You're out of credits.{" "}
            <a href="/credits" className="font-medium underline">
              Set up a Worker node
            </a>{" "}
            to earn more by contributing compute.
          </div>
        )}

        {/* Input container */}
        <div className="relative rounded-xl border border-border bg-surface focus-within:border-accent/50">
          <textarea
            ref={textareaRef}
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder={
              isOutOfCredits
                ? "No credits remaining..."
                : "Send a message..."
            }
            disabled={isDisabled || isOutOfCredits}
            rows={1}
            className="max-h-48 min-h-[44px] w-full resize-none bg-transparent px-4 py-3 pr-14 text-sm text-gray-100 placeholder-gray-500 focus:outline-none disabled:opacity-50"
          />

          {/* Send / Stop button */}
          <div className="absolute bottom-2 right-2">
            {isDisabled ? (
              <button
                onClick={onStop}
                className="flex h-8 w-8 items-center justify-center rounded-lg bg-red-500/20 text-red-400 transition-colors hover:bg-red-500/30"
                title="Stop generating"
              >
                <StopIcon />
              </button>
            ) : (
              <button
                onClick={handleSend}
                disabled={!input.trim() || isOutOfCredits}
                className="flex h-8 w-8 items-center justify-center rounded-lg bg-accent text-white transition-colors hover:bg-accent-hover disabled:opacity-30 disabled:hover:bg-accent"
                title="Send message"
              >
                <SendIcon />
              </button>
            )}
          </div>
        </div>

        {/* Cost estimate */}
        <div className="mt-2 flex items-center justify-between px-1">
          <span className="text-xs text-gray-600">
            Shift+Enter for new line
          </span>
          {estimate && (
            <span
              className={`text-xs ${estimate.can_afford ? "text-gray-500" : "text-credit-red"}`}
            >
              ~{estimate.estimated_cost.toLocaleString()} credits (
              {estimate.cost_per_output_token}/token, depth{" "}
              {estimate.pipeline_depth})
              {!estimate.can_afford && " - insufficient credits"}
            </span>
          )}
        </div>
      </div>
    </div>
  );
}

function SendIcon() {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      width="16"
      height="16"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="m5 12 7-7 7 7" />
      <path d="M12 19V5" />
    </svg>
  );
}

function StopIcon() {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      width="14"
      height="14"
      viewBox="0 0 24 24"
      fill="currentColor"
    >
      <rect x="4" y="4" width="16" height="16" rx="2" />
    </svg>
  );
}
