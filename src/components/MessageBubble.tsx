import type { UIMessage } from "@/types";
import { MarkdownRenderer } from "./MarkdownRenderer";
import { StreamingIndicator } from "./StreamingIndicator";
import { ErrorMessage } from "./ErrorMessage";

interface MessageBubbleProps {
  message: UIMessage;
}

export function MessageBubble({ message }: MessageBubbleProps) {
  const isUser = message.role === "user";

  return (
    <div
      className={`flex w-full gap-4 px-4 py-6 ${
        isUser ? "bg-transparent" : "bg-surface/50"
      }`}
    >
      {/* Avatar */}
      <div className="flex shrink-0 items-start pt-1">
        <div
          className={`flex h-7 w-7 items-center justify-center rounded-md text-xs font-semibold ${
            isUser
              ? "bg-accent/20 text-accent"
              : "bg-emerald-500/20 text-emerald-400"
          }`}
        >
          {isUser ? "U" : "T"}
        </div>
      </div>

      {/* Content */}
      <div className="min-w-0 flex-1">
        <div className="mb-1 text-xs font-medium text-gray-400">
          {isUser ? "You" : "Tokenator"}
        </div>

        {isUser ? (
          <div className="whitespace-pre-wrap text-sm leading-relaxed text-gray-100">
            {message.content}
          </div>
        ) : (
          <>
            {/* Waiting for first token */}
            {message.isStreaming && !message.content && <StreamingIndicator />}

            {/* Streamed / complete content */}
            {message.content && (
              <MarkdownRenderer
                content={message.content}
                isStreaming={message.isStreaming}
              />
            )}

            {/* Error */}
            {message.error && (
              <ErrorMessage
                code={message.error.code}
                message={message.error.message}
              />
            )}

            {/* Usage info */}
            {message.usage && !message.isStreaming && (
              <div className="mt-3 flex items-center gap-3 text-xs text-gray-500">
                <span>{message.usage.completion_tokens} tokens</span>
                <span className="text-gray-600">|</span>
                <span>{message.usage.credits_used} credits used</span>
                <span className="text-gray-600">|</span>
                <span>pipeline depth: {message.usage.pipeline_depth}</span>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}
