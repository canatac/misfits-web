/**
 * misfits-web#1360: the inbox, and every folder, showed "Connexion au compte
 * impossible", always, no request for the emails sent. The sign-in with
 * GitHub sets the `mfa_session` cookie httpOnly (api/auth/callback): this
 * script never sees it in document.cookie, so hydrate() skipped the restore
 * at every page load after the first one; the middleware, which reads it,
 * still showed /mail, without a session: "Mail session missing".
 */
import { beforeEach, describe, expect, it, vi } from "vitest";

function createSession() {
  const now = Date.now();
  return {
    id: "session-1360",
    accessToken: "access-1360",
    refreshToken: "refresh-1360",
    expiresAt: now + 15 * 60 * 1000,
    refreshExpiresAt: now + 24 * 60 * 60 * 1000,
    issuedAt: now,
    user: {
      id: "user-1360",
      email: "user@example.test",
      role: "user" as const,
      twoFactorEnabled: false,
      createdAt: "2026-01-01T00:00:00.000Z",
      updatedAt: "2026-01-01T00:00:00.000Z",
    },
  };
}

const json = (status: number, body: unknown) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json" },
  });

const refreshCalls = (fetchMock: ReturnType<typeof vi.fn>) =>
  fetchMock.mock.calls.filter(([input]) =>
    String(input).endsWith("/auth/refresh")
  ).length;

describe("a page load restores a session whose cookie is httpOnly (#1360)", () => {
  beforeEach(() => {
    vi.resetModules();
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
    // No cookie this script can read: the httpOnly one goes to the backend
    // with credentials: "include", unseen in document.cookie.
    document.cookie = "mfa_session=; Max-Age=0; Path=/";
    document.cookie = "mfa_oauth_provider=; Max-Age=0; Path=/";
  });

  it("restores the session, so the mail identity of the inbox is there", async () => {
    const fetchMock = vi.fn(async () =>
      json(200, { session: createSession() })
    );
    vi.stubGlobal("fetch", fetchMock);
    const { hasSessionCookie } = await import("@/lib/session");
    const { hasMailIdentity } = await import("@/lib/mail-api");
    const { useAuthStore } = await import("@/stores/auth-store");
    expect(hasSessionCookie()).toBe(false);

    await useAuthStore.getState().hydrate();

    expect(refreshCalls(fetchMock)).toBe(1);
    expect(fetchMock).toHaveBeenCalledWith(
      "/api/auth/refresh",
      expect.objectContaining({ method: "POST", credentials: "include" })
    );
    expect(useAuthStore.getState().isAuthenticated).toBe(true);
    // performFetchEmails stopped on this before sending any request.
    expect(hasMailIdentity()).toBe(true);
  });

  it("a visitor without any session stays signed out", async () => {
    const fetchMock = vi.fn(async () => json(401, { code: "AUTH_INVALID" }));
    vi.stubGlobal("fetch", fetchMock);
    const { useAuthStore } = await import("@/stores/auth-store");

    await expect(useAuthStore.getState().hydrate()).resolves.toBeUndefined();

    expect(useAuthStore.getState().isAuthenticated).toBe(false);
    expect(useAuthStore.getState().session).toBeNull();
  });

  it("a sign-in done while a refused restore was in flight is kept", async () => {
    let answer: (response: Response) => void = () => {};
    const fetchMock = vi.fn(
      () =>
        new Promise<Response>((resolve) => {
          answer = resolve;
        })
    );
    vi.stubGlobal("fetch", fetchMock);
    const { storeSession, loadSession } = await import("@/lib/session");
    const { useAuthStore } = await import("@/stores/auth-store");

    const hydrated = useAuthStore.getState().hydrate();
    // The sign-in completes first, then the restore is refused.
    storeSession(createSession(), true);
    answer(json(401, { code: "AUTH_INVALID" }));
    await hydrated;

    expect(loadSession()?.id).toBe("session-1360");
  });
});
