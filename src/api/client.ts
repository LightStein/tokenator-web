import type { ApiError } from "@/types";

const API_URL = import.meta.env.VITE_API_URL || "/v1";

export class ApiClientError extends Error {
  constructor(
    public status: number,
    public code: string,
    public override message: string,
    public details?: Record<string, unknown>,
  ) {
    super(message);
    this.name = "ApiClientError";
  }
}

let accessToken: string | null = null;
let onUnauthorized: (() => Promise<boolean>) | null = null;

export function setAccessToken(token: string | null): void {
  accessToken = token;
}

export function getAccessToken(): string | null {
  return accessToken;
}

export function setOnUnauthorized(handler: () => Promise<boolean>): void {
  onUnauthorized = handler;
}

function buildHeaders(extra?: Record<string, string>): Record<string, string> {
  const headers: Record<string, string> = {
    "Content-Type": "application/json",
    ...extra,
  };
  if (accessToken) {
    headers["Authorization"] = `Bearer ${accessToken}`;
  }
  return headers;
}

export async function apiFetch<T>(
  path: string,
  options: RequestInit & { skipAuth?: boolean } = {},
): Promise<T> {
  const { skipAuth, ...fetchOptions } = options;
  const url = `${API_URL}${path}`;

  const headers = buildHeaders(
    fetchOptions.headers as Record<string, string> | undefined,
  );
  if (skipAuth) {
    delete headers["Authorization"];
  }

  const response = await fetch(url, {
    ...fetchOptions,
    headers,
    credentials: "include", // Send httpOnly cookies for refresh token
  });

  if (response.status === 401 && !skipAuth && onUnauthorized) {
    const refreshed = await onUnauthorized();
    if (refreshed) {
      // Retry the request with new token
      const retryHeaders = buildHeaders(
        fetchOptions.headers as Record<string, string> | undefined,
      );
      const retryResponse = await fetch(url, {
        ...fetchOptions,
        headers: retryHeaders,
        credentials: "include",
      });
      if (!retryResponse.ok) {
        await throwApiError(retryResponse);
      }
      if (retryResponse.status === 204) {
        return undefined as T;
      }
      return retryResponse.json() as Promise<T>;
    }
    throw new ApiClientError(401, "UNAUTHORIZED", "Session expired");
  }

  if (!response.ok) {
    await throwApiError(response);
  }

  if (response.status === 204) {
    return undefined as T;
  }

  return response.json() as Promise<T>;
}

async function throwApiError(response: Response): Promise<never> {
  let code = "INTERNAL_ERROR";
  let message = `Request failed with status ${response.status}`;
  let details: Record<string, unknown> | undefined;

  try {
    const body = (await response.json()) as ApiError;
    if (body.error) {
      code = body.error.code;
      message = body.error.message;
      details = body.error.details;
    }
  } catch {
    // Response body isn't valid JSON, use defaults
  }

  throw new ApiClientError(response.status, code, message, details);
}

/**
 * Raw fetch for streaming endpoints. Returns the raw Response.
 * Caller is responsible for reading the stream.
 */
export async function apiStreamFetch(
  path: string,
  options: RequestInit = {},
): Promise<Response> {
  const url = `${API_URL}${path}`;
  const headers = buildHeaders(
    options.headers as Record<string, string> | undefined,
  );

  const response = await fetch(url, {
    ...options,
    headers,
    credentials: "include",
  });

  if (!response.ok) {
    await throwApiError(response);
  }

  return response;
}

export { API_URL };
