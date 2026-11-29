/**
 * misfits-web#1360: after a page load, the session is restored by a refresh
 * that answers after the first render. The fetch of the first render stopped
 * on "Mail session missing"; the post-deploy check saw no request for the
 * emails of the inbox in 30 s, the list waiting for its polling.
 */
import { act, renderHook } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

function createSession() {
  const now = Date.now();
  return {
    id: "session-1360b",
    accessToken: "access-1360b",
    refreshToken: "refresh-1360b",
    expiresAt: now + 15 * 60 * 1000,
    refreshExpiresAt: now + 24 * 60 * 60 * 1000,
    issuedAt: now,
    user: {
      id: "user-1360b",
      email: "user@example.test",
      role: "user" as const,
      twoFactorEnabled: false,
      createdAt: "2026-01-01T00:00:00.000Z",
      updatedAt: "2026-01-01T00:00:00.000Z",
    },
  };
}

const inboxCalls = (fetchMock: ReturnType<typeof vi.fn>) =>
  fetchMock.mock.calls.filter(([input]) =>
    String(input).startsWith("/api/emails?folder=inbox")
  ).length;

describe("the inbox is fetched once the session is restored (#1360)", () => {
  beforeEach(() => {
    vi.resetModules();
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
  });

  it("sends its request when the session arrives, without waiting for the polling", async () => {
    const fetchMock = vi.fn(
      async () =>
        new Response(JSON.stringify({ emails: [], total: 0 }), {
          status: 200,
          headers: { "Content-Type": "application/json" },
        })
    );
    vi.stubGlobal("fetch", fetchMock);
    const { useEmailListFetch } =
      await import("@/components/mail/parts/email-list/use-email-list-hotkeys");
    const { useAuthStore } = await import("@/stores/auth-store");
    const { useEmailStore } = await import("@/stores/email-store");
    const { applySession } = await import("@/stores/auth-store/apply-session");

    // The first render: no session yet, no request, the error of the list.
    renderHook(() => useEmailListFetch("inbox"));
    await act(async () => {});
    expect(inboxCalls(fetchMock)).toBe(0);
    expect(useEmailStore.getState().error).toMatch(/Mail session missing/);

    // The restore answers: the list is fetched at once.
    await act(async () => {
      applySession(useAuthStore.setState, createSession(), true);
    });
    expect(inboxCalls(fetchMock)).toBe(1);
    expect(useEmailStore.getState().error).toBeNull();
  });
});
