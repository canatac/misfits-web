/**
 * Zustand auth store for misfits.ai Mail.
 * See docs in ./auth-store/* for helpers.
 */

import { create } from "zustand";
import type { AuthError, User } from "@/types/auth";
import { ApiError } from "@/lib/api-client";
import {
  apiLogin,
  apiLogout,
  apiRestoreSession,
  apiRegister,
  apiResetPassword,
  apiRequestPasswordReset,
  apiVerify2FA,
  apiRefresh,
} from "@/lib/api-auth";
import {
  audit,
  clearSession,
  consumePendingOAuthProvider,
  loadSession,
  recordSessionId,
} from "@/lib/session";
import { shouldUseDemoMode, createDemoSession } from "@/lib/demo-mode";
import { normalizeSession } from "./auth-store/normalize";
import {
  canAttempt,
  recordFailure,
  toAuthError,
  type RateLimiter,
} from "./auth-store/rate-limit";
import { applySession, isTwoFactorChallenge } from "./auth-store/apply-session";
import type { AuthStore } from "./auth-store/types";

export type { AuthStore } from "./auth-store/types";

/**
 * One hydration at a time (misfits-web#1325): the session lives in memory
 * only, so every page load restores it with a refresh of the session cookie.
 * A second hydrate() while the first waits for its refresh sent the same
 * refresh token again; the backend rotates it at the first use, answered
 * 401 AUTH_INVALID to the second, and its catch cleared the session the
 * first had just restored: the user was sent to /login. Concurrent callers
 * now share the first one.
 */
let hydrating: ReturnType<AuthStore["hydrate"]> | null = null;

const limiter: RateLimiter = {
  attempts: 0,
  windowStart: Date.now(),
  blockedUntil: 0,
};

export const useAuthStore = create<AuthStore>((set, get) => ({
  user: null,
  session: null,
  isAuthenticated: false,
  isLoading: false,
  error: null,
  pendingTwoFactorChallengeId: null,

  login: async (credentials) => {
    set({ isLoading: true, error: null });

    const gate = canAttempt(limiter);
    if (!gate.ok) {
      set({
        isLoading: false,
        error: {
          code: "rate_limited",
          message: "Too many login attempts. Please try again later.",
          retryAfter: gate.retryAfter,
        },
      });
      audit("rate_limited", "Client-side rate limit triggered.");
      return;
    }

    try {
      if (shouldUseDemoMode()) {
        const session = createDemoSession(credentials.email);
        applySession(set, session, credentials.remember ?? false);
        audit("login", `Demo login as ${credentials.email}`);
        return;
      }

      const res = await apiLogin(credentials.email, credentials.password);
      if (isTwoFactorChallenge(res)) {
        set({
          isLoading: false,
          pendingTwoFactorChallengeId: res.challengeId,
          error: null,
        });
        return;
      }
      applySession(
        set,
        normalizeSession(res.session as unknown as Record<string, unknown>),
        credentials.remember ?? false
      );
      audit("login", `Signed in as ${res.session.user.email}`);
    } catch (err) {
      if (
        err instanceof ApiError &&
        err.isNetworkError &&
        shouldUseDemoMode()
      ) {
        const session = createDemoSession(credentials.email);
        applySession(set, session, credentials.remember ?? false);
        audit(
          "login",
          `Demo login (backend unreachable) as ${credentials.email}`
        );
        return;
      }

      if (err instanceof ApiError && err.status === 0) {
        // network — don't burn a retry
      } else {
        recordFailure(limiter);
      }
      set({ isLoading: false, error: toAuthError(err) });
      throw err;
    }
  },

  register: async (credentials) => {
    set({ isLoading: true, error: null });
    try {
      const res = await apiRegister(
        credentials.first_name,
        credentials.last_name,
        credentials.password,
        credentials.condition_accepted
      );
      applySession(set, res.session, true);
      audit("register", `New account ${res.session.user.email}`);
    } catch (err) {
      set({ isLoading: false, error: toAuthError(err) });
      throw err;
    }
  },

  verify2FA: async (challenge) => {
    set({ isLoading: true, error: null });
    try {
      const res = await apiVerify2FA(challenge.challengeId, challenge.code);
      applySession(set, res.session, true);
      audit("2fa_success", `2FA verified for ${res.session.user.email}`);
    } catch (err) {
      audit("2fa_fail", "2FA verification failed.");
      set({ isLoading: false, error: toAuthError(err) });
      throw err;
    }
  },

  logout: async () => {
    set({ isLoading: true });
    try {
      await apiLogout();
    } finally {
      clearSession();
      set({
        user: null,
        session: null,
        isAuthenticated: false,
        isLoading: false,
        error: null,
        pendingTwoFactorChallengeId: null,
      });
      audit("logout", "User signed out.");
    }
  },

  requestPasswordReset: async (request) => {
    set({ isLoading: true, error: null });
    try {
      await apiRequestPasswordReset(request.email);
      set({ isLoading: false });
      audit("password_reset_request", `Reset requested for ${request.email}`);
    } catch (err) {
      set({ isLoading: false, error: toAuthError(err) });
      throw err;
    }
  },

  resetPassword: async (confirmation) => {
    set({ isLoading: true, error: null });
    try {
      await apiResetPassword(confirmation.token, confirmation.newPassword);
      set({ isLoading: false });
      audit("password_reset", "Password successfully reset.");
    } catch (err) {
      set({ isLoading: false, error: toAuthError(err) });
      throw err;
    }
  },

  refreshSession: async () => {
    const current = get().session;
    if (!current) return;
    try {
      const session = await apiRefresh(current.refreshToken);
      applySession(set, session, true);
      audit("refresh", "Access token refreshed.");
    } catch (err) {
      clearSession();
      set({
        session: null,
        user: null,
        isAuthenticated: false,
        error: toAuthError(err),
      });
    }
  },

  clearError: () => set({ error: null }),

  hydrate: () => {
    if (hydrating) return hydrating;
    hydrating = hydrateOnce(set).finally(() => {
      hydrating = null;
    });
    return hydrating;
  },
}));

async function hydrateOnce(
  set: (partial: Partial<AuthStore>) => void
): ReturnType<AuthStore["hydrate"]> {
  const oauthProvider = consumePendingOAuthProvider();
  const session = loadSession();
  if (session) {
    recordSessionId(session.id);
    set({
      session,
      user: session.user,
      isAuthenticated: true,
    });
    if (oauthProvider) {
      audit("login", "OAuth sign-in completed.");
      return { fromOAuth: true, provider: oauthProvider };
    }
    return;
  }

  // No session in memory: restore it from the session cookie, whether this
  // script can read the cookie or not (misfits-web#1360). The sign-in with
  // GitHub sets `mfa_session` httpOnly (api/auth/callback): document.cookie
  // never shows it, so a check of hasSessionCookie() skipped the restore at
  // every page load after the first one; the middleware, which reads the
  // cookie, still showed /mail, without a session: "Mail session missing",
  // no request for the emails, "Connexion au compte impossible" in every
  // folder. Without any cookie, the backend answers 401 and nothing changes.
  try {
    const restored = await apiRestoreSession();
    applySession(set, restored, true);
    if (oauthProvider) {
      audit("login", "OAuth sign-in completed.");
      return { fromOAuth: true, provider: oauthProvider };
    }
  } catch {
    // A sign-in done while the restore was in flight is kept.
    if (loadSession()) return;
    clearSession();
    set({
      session: null,
      user: null,
      isAuthenticated: false,
      error: null,
      pendingTwoFactorChallengeId: null,
      isLoading: false,
    });
  }
}

export const selectUser = (s: AuthStore): User | null => s.user;
export const selectIsAuthenticated = (s: AuthStore): boolean =>
  s.isAuthenticated;
export const selectAuthError = (s: AuthStore): AuthError | null => s.error;
export const selectAuthLoading = (s: AuthStore): boolean => s.isLoading;
export const selectTwoFactorEnabled = (s: AuthStore): boolean =>
  s.user?.twoFactorEnabled ?? false;
