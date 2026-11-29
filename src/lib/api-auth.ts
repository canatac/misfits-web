/**
 * Auth-specific endpoint helpers.
 *
 * Thin wrappers around {@link apiClient} so the store/hooks stay declarative.
 * Extracted from `api-client.ts` to keep that file focused on the transport
 * layer (fetch, refresh, error parsing). No parent-level imports — this file
 * only depends on `api-client` and shared types.
 */

import { ApiError, apiClient, getApiBaseUrl } from "@/lib/api-client";
import { parseSession } from "@/lib/session-payload";
import type {
  AuthApiResponse,
  LoginResponse,
  RefreshSessionResponse,
  Session,
} from "@/types/auth";

function requireSession(raw: unknown): Session {
  const session = parseSession(raw);
  if (!session) {
    throw new ApiError(500, "Invalid session payload from auth endpoint.", {
      code: "server",
    });
  }
  return session;
}

export async function apiLogin(
  email: string,
  password: string
): Promise<LoginResponse> {
  return apiClient.post<LoginResponse>(
    "/auth/login",
    { email, password },
    { skipAuth: true }
  );
}

export async function apiRegister(
  first_name: string,
  last_name: string,
  password: string,
  condition_accepted: boolean
): Promise<AuthApiResponse> {
  return apiClient.post<AuthApiResponse>(
    "/auth/register",
    { first_name, last_name, password, condition_accepted },
    { skipAuth: true }
  );
}

export async function apiLogout(): Promise<void> {
  try {
    await apiClient.post<void>("/auth/logout", {});
  } catch {
    // Even if the server call fails we clear locally — best effort.
  }
}

export async function apiVerify2FA(
  challengeId: string,
  code: string
): Promise<AuthApiResponse> {
  return apiClient.post<AuthApiResponse>(
    "/auth/2fa/verify",
    { challengeId, code },
    { skipAuth: true }
  );
}

export async function apiRequestPasswordReset(
  email: string
): Promise<{ requested: boolean }> {
  return apiClient.post<{ requested: boolean }>(
    "/auth/password-reset/request",
    { email },
    { skipAuth: true }
  );
}

export async function apiResetPassword(
  token: string,
  newPassword: string
): Promise<{ success: boolean }> {
  return apiClient.post<{ success: boolean }>(
    "/auth/password-reset/confirm",
    { token, newPassword },
    { skipAuth: true }
  );
}

/** Redirects the browser to the backend to initiate OAuth with GitHub. */
export function initiateGithubLogin(redirectPath?: string): void {
  const safeRedirect =
    redirectPath &&
    redirectPath.startsWith("/") &&
    !redirectPath.startsWith("//")
      ? redirectPath
      : null;

  try {
    if (safeRedirect) {
      document.cookie = `mfa_post_login_redirect=${encodeURIComponent(safeRedirect)}; Path=/; Max-Age=600; SameSite=Lax; Secure`;
    }
  } catch {
    // ignore cookie write failures
  }

  // The API base is the relative "/api" in production: new URL() without a
  // base throws on it ("is not a valid URL"), and the sign-in never started
  // (reimagined-guide#736). Built as a string, it works relative or absolute.
  const start = `${getApiBaseUrl()}/auth/oauth/github`;
  window.location.href = safeRedirect
    ? `${start}?redirect=${encodeURIComponent(safeRedirect)}`
    : start;
}

/**
 * One refresh of the session cookie at a time (misfits-web#1325): the
 * backend rotates the refresh token at its first use, so a second refresh
 * sent while the first is in flight carries a token already used and is
 * answered 401 AUTH_INVALID. Concurrent callers share the first request.
 */
let restoring: Promise<Session> | null = null;

function restoreOnce(): Promise<Session> {
  if (restoring) return restoring;
  restoring = apiClient
    .post<RefreshSessionResponse>("/auth/refresh", undefined, {
      skipAuth: true,
    })
    .then((res) => requireSession(res.session as unknown))
    .finally(() => {
      restoring = null;
    });
  return restoring;
}

/** Used by the store's `refreshSession` action when a manual refresh is needed. */
export async function apiRefresh(refreshToken: string): Promise<Session> {
  void refreshToken;
  return restoreOnce();
}

export async function apiRestoreSession(): Promise<Session> {
  return restoreOnce();
}
