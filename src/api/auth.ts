import { apiFetch, setAccessToken } from "./client";
import type { AuthResponse, LoginRequest, SignupRequest } from "@/types";

export async function login(request: LoginRequest): Promise<AuthResponse> {
  const response = await apiFetch<AuthResponse>("/auth/login", {
    method: "POST",
    body: JSON.stringify(request),
    skipAuth: true,
  });
  setAccessToken(response.access_token);
  return response;
}

export async function signup(request: SignupRequest): Promise<AuthResponse> {
  const response = await apiFetch<AuthResponse>("/auth/signup", {
    method: "POST",
    body: JSON.stringify(request),
    skipAuth: true,
  });
  setAccessToken(response.access_token);
  return response;
}

export async function refreshToken(): Promise<string | null> {
  try {
    const response = await apiFetch<{ access_token: string }>(
      "/auth/refresh",
      {
        method: "POST",
        skipAuth: true,
      },
    );
    setAccessToken(response.access_token);
    return response.access_token;
  } catch {
    setAccessToken(null);
    return null;
  }
}

export async function logout(): Promise<void> {
  try {
    await apiFetch<void>("/auth/logout", { method: "POST" });
  } finally {
    setAccessToken(null);
  }
}
