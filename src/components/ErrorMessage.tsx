interface ErrorMessageProps {
  code: string;
  message: string;
}

const ERROR_DESCRIPTIONS: Record<string, string> = {
  INSUFFICIENT_CREDITS:
    "You don't have enough credits to complete this request. Contribute compute by running a Worker node to earn more.",
  NO_AVAILABLE_NODES:
    "No nodes are currently available to serve this model. Try again in a moment.",
  PIPELINE_BROKEN:
    "The inference pipeline was interrupted. Your credits for unprocessed tokens have been refunded.",
  RATE_LIMITED: "You're sending requests too quickly. Please wait a moment.",
  STREAM_ERROR: "The connection was interrupted. Please try again.",
  INTERNAL_ERROR: "Something went wrong on our end. Please try again.",
};

export function ErrorMessage({ code, message }: ErrorMessageProps) {
  const description = ERROR_DESCRIPTIONS[code];

  return (
    <div className="mt-2 rounded-lg border border-red-500/30 bg-red-500/10 px-4 py-3">
      <div className="flex items-start gap-3">
        <div className="mt-0.5 shrink-0">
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
            className="text-red-400"
          >
            <circle cx="12" cy="12" r="10" />
            <line x1="12" y1="8" x2="12" y2="12" />
            <line x1="12" y1="16" x2="12.01" y2="16" />
          </svg>
        </div>
        <div>
          <p className="text-sm font-medium text-red-300">{message}</p>
          {description && (
            <p className="mt-1 text-xs text-red-300/70">{description}</p>
          )}
          {code === "INSUFFICIENT_CREDITS" && (
            <a
              href="/credits"
              className="mt-2 inline-block text-xs font-medium text-accent hover:underline"
            >
              View Credit Dashboard
            </a>
          )}
        </div>
      </div>
    </div>
  );
}
