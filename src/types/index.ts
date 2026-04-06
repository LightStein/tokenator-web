// ============================================================
// Auth
// ============================================================
export interface User {
  user_id: string;
  email: string;
  display_name: string;
  balance: number;
  created_at: string;
}

export interface AuthResponse {
  user: User;
  access_token: string;
}

export interface LoginRequest {
  email: string;
  password: string;
}

export interface SignupRequest {
  email: string;
  password: string;
  display_name?: string;
  invite_code?: string;
}

// ============================================================
// Credits
// ============================================================
export interface CreditBalance {
  balance: number;
  held: number;
  available: number;
  earn_rate: number;
}

export type TransactionType =
  | "spend"
  | "earn"
  | "escrow_hold"
  | "escrow_refund"
  | "starter_grant";

export interface Transaction {
  txn_id: string;
  amount: number;
  type: TransactionType;
  session_id: string | null;
  description: string;
  created_at: string;
}

export interface TransactionsResponse {
  transactions: Transaction[];
  total: number;
}

// ============================================================
// Models
// ============================================================
export type ModelStatus = "available" | "degraded" | "unavailable";

export interface Model {
  model_id: string;
  display_name: string;
  parameters: string;
  quantization: string;
  available_nodes: number;
  pipeline_depth: number;
  cost_per_token: number;
  status: ModelStatus;
}

// ============================================================
// Chat
// ============================================================
export interface ChatMessage {
  role: "user" | "assistant" | "system";
  content: string;
}

export interface ChatRequest {
  model: string;
  messages: ChatMessage[];
  max_tokens?: number;
  temperature?: number;
  top_p?: number;
  top_k?: number;
  stream?: boolean;
}

export interface ChatUsage {
  prompt_tokens: number;
  completion_tokens: number;
  credits_used: number;
  pipeline_depth: number;
}

export interface ChatCompletionResponse {
  id: string;
  model: string;
  choices: {
    message: ChatMessage;
    finish_reason: "stop" | "length" | "error";
  }[];
  usage: ChatUsage;
}

export interface CostEstimate {
  estimated_cost: number;
  pipeline_depth: number;
  cost_per_output_token: number;
  can_afford: boolean;
}

// ============================================================
// SSE Events from /chat/completions stream
// ============================================================
export type SSEEvent =
  | { type: "token"; data: { t: string } }
  | { type: "usage"; data: ChatUsage }
  | { type: "done"; data: Record<string, never> }
  | { type: "error"; data: { code: string; message: string } };

// ============================================================
// SSE Events from /events stream (account events)
// ============================================================
export type AccountEvent =
  | {
      type: "credit_update";
      data: { balance: number; earn_rate: number };
    }
  | { type: "system"; data: { message: string } };

// ============================================================
// API Error
// ============================================================
export type ErrorCode =
  | "INSUFFICIENT_CREDITS"
  | "NO_AVAILABLE_NODES"
  | "RATE_LIMITED"
  | "INVALID_MODEL"
  | "SESSION_NOT_FOUND"
  | "UNAUTHORIZED"
  | "INTERNAL_ERROR"
  | "PIPELINE_BROKEN";

export interface ApiError {
  error: {
    code: ErrorCode;
    message: string;
    details?: Record<string, unknown>;
  };
}

// ============================================================
// UI State
// ============================================================
export type StreamingState = "idle" | "waiting" | "streaming";

export interface UIMessage {
  id: string;
  role: "user" | "assistant";
  content: string;
  timestamp: number;
  usage?: ChatUsage;
  error?: { code: string; message: string };
  isStreaming?: boolean;
}

// ============================================================
// Network
// ============================================================
export interface NetworkStatus {
  total_nodes: number;
  online_nodes: number;
  active_sessions: number;
  models: Model[];
}
