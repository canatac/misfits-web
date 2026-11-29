/**
 * misfits-web#1325: after the deploy, "compose" found the page on /login.
 * The journal of the session of the post-deploy check (#1345) showed, during
 * "mail": "POST auth/refresh 200, POST auth/refresh 401 AUTH_INVALID (1 other
 * refresh in flight)". The session lives in memory only, so a page load
 * restores it with a refresh of the session cookie; a second hydrate()
 * while the first waited sent the same refresh token again, the backend,
 * which rotates it at its first use, answered 401, and the catch of the
 * second cleared the session the first had restored.
 */
import { beforeEach, describe, expect, it, vi } from "vitest";

function createSession() {
  const now = Date.now();
  return {
    id: "session-1325",
    accessToken: "access-1325",
    refreshToken: "refresh-1325",
    expiresAt: now + 15 * 60 * 1000,
    refreshExpiresAt: now + 24 * 60 * 60 * 1000,
    issuedAt: now,
    user: {
      id: "user-1325",
      email: "user@example.test",
      role: "admin" as const,
      twoFactorEnabled: false,
      createdAt: "2026-01-01T00:00:00.000Z",
      updatedAt: "2026-01-01T00:00:00.000Z",
    },
  };
}

/** A backend that rotates the refresh token: only its first use is valid. */
function rotatingBackend() {
  let used = false;
  return vi.fn(async (input: RequestInfo | URL) => {
    const url = String(input);
    if (!url.endsWith("/auth/refresh")) {
      return new Response("{}", { status: 200 });
    }
    // The answer comes later, so a second caller can start meanwhile.
    await new Promise((resolve) => setTimeout(resolve, 10));
    if (used) {
      return new Response(
        JSON.stringify({ code: "AUTH_INVALID", message: "invalid" }),
        { status: 401, headers: { "Content-Type": "application/json" } }
      );
    }
    used = true;
    return new Response(JSON.stringify({ session: createSession() }), {
      status: 200,
      headers: { "Content-Type": "application/json" },
    });
  });
}

const refreshCalls = (fetchMock: ReturnType<typeof vi.fn>) =>
  fetchMock.mock.calls.filter(([input]) =>
    String(input).endsWith("/auth/refresh")
  ).length;

describe("a page load restores the session once (#1325)", () => {
  beforeEach(() => {
    vi.resetModules();
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
    // The cookie of the session, the full session not in memory: a page
    // load after the sign-in.
    document.cookie = "mfa_session=session-1325; Path=/";
  });

  it("two hydrate() at once send one refresh and keep the user signed in", async () => {
    const fetchMock = rotatingBackend();
    vi.stubGlobal("fetch", fetchMock);
    const { useAuthStore } = await import("@/stores/auth-store");

    await Promise.all([
      useAuthStore.getState().hydrate(),
      useAuthStore.getState().hydrate(),
    ]);

    expect(refreshCalls(fetchMock)).toBe(1);
    const state = useAuthStore.getState();
    expect(state.isAuthenticated).toBe(true);
    expect(state.session?.id).toBe("session-1325");
  });

  it("a restore and a refresh at once share one request", async () => {
    const fetchMock = rotatingBackend();
    vi.stubGlobal("fetch", fetchMock);
    const { apiRefresh, apiRestoreSession } = await import("@/lib/api-auth");

    const [restored, refreshed] = await Promise.all([
      apiRestoreSession(),
      apiRefresh("refresh-1325"),
    ]);

    expect(refreshCalls(fetchMock)).toBe(1);
    expect(restored.id).toBe("session-1325");
    expect(refreshed.id).toBe("session-1325");
  });

  it("a later hydrate(), the session in memory, sends no refresh", async () => {
    const fetchMock = rotatingBackend();
    vi.stubGlobal("fetch", fetchMock);
    const { useAuthStore } = await import("@/stores/auth-store");

    await useAuthStore.getState().hydrate();
    await useAuthStore.getState().hydrate();

    expect(refreshCalls(fetchMock)).toBe(1);
    expect(useAuthStore.getState().isAuthenticated).toBe(true);
  });

  it("a refused restore still signs the user out", async () => {
    const fetchMock = vi.fn(
      async () =>
        new Response(JSON.stringify({ code: "AUTH_INVALID" }), {
          status: 401,
          headers: { "Content-Type": "application/json" },
        })
    );
    vi.stubGlobal("fetch", fetchMock);
    const { useAuthStore } = await import("@/stores/auth-store");

    await useAuthStore.getState().hydrate();

    expect(useAuthStore.getState().isAuthenticated).toBe(false);
    expect(useAuthStore.getState().session).toBeNull();
  });
});
