/**
 * The proxy routes /api/external-accounts/* (reimagined-guide#784, #861,
 * #866): the fallback addresses of the backend (#871), a 502 instead of a
 * 500 when none answers, and the authentication forwarded.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const fetchMock = vi.fn();
vi.stubGlobal("fetch", fetchMock);

import { BACKEND_UNAVAILABLE, fetchBackend } from "@/lib/backend-fetch";
import { resolveBackendBaseUrlCandidates } from "@/lib/proxy-auth";
import { GET as providers } from "@/app/api/external-accounts/oauth2/providers/route";
import { GET as list, POST as create } from "@/app/api/external-accounts/route";
import { POST as sync } from "@/app/api/external-accounts/[id]/sync/route";

const ok = () =>
  new Response(JSON.stringify({ providers: [] }), {
    status: 200,
    headers: { "Content-Type": "application/json" },
  });

function signedIn(method = "GET", body?: string): Request {
  return new Request("http://web.test/api/external-accounts", {
    method,
    body,
    headers: {
      Authorization: "Bearer token-1",
      Cookie: "mfa_session=s1",
      "x-user-id": "user-1",
      "x-user-email": "user@example.test",
    },
  });
}

describe("fetchBackend", () => {
  beforeEach(() => {
    fetchMock.mockReset();
    vi.stubEnv("NODE_ENV", "production");
  });
  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it("tries the next address when one does not answer", async () => {
    const candidates = resolveBackendBaseUrlCandidates();
    expect(candidates.length).toBeGreaterThan(1);
    fetchMock
      .mockRejectedValueOnce(new TypeError("fetch failed"))
      .mockResolvedValueOnce(ok());
    const res = await fetchBackend("/api/external-accounts/oauth2/providers");
    expect(res.status).toBe(200);
    expect(fetchMock.mock.calls.map((call) => call[0])).toEqual([
      `${candidates[0]}/api/external-accounts/oauth2/providers`,
      `${candidates[1]}/api/external-accounts/oauth2/providers`,
    ]);
  });

  it("returns an answer of the backend as it is, a 500 too, without another address", async () => {
    fetchMock.mockResolvedValueOnce(new Response("{}", { status: 500 }));
    expect((await fetchBackend("/api/external-accounts")).status).toBe(500);
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it("answers 502 backend_unavailable when no address answers, never an address", async () => {
    fetchMock.mockRejectedValue(
      new TypeError("getaddrinfo ENOTFOUND email-api")
    );
    const res = await fetchBackend("/api/external-accounts");
    expect(res.status).toBe(502);
    const text = await res.text();
    expect(JSON.parse(text)).toEqual(BACKEND_UNAVAILABLE);
    expect(text).not.toContain("email-api");
    expect(fetchMock).toHaveBeenCalledTimes(
      resolveBackendBaseUrlCandidates().length
    );
  });

  it("bounds a GET in time, never a POST", async () => {
    fetchMock.mockResolvedValue(ok());
    await fetchBackend("/api/external-accounts");
    await fetchBackend("/api/external-accounts", {
      method: "POST",
      body: "{}",
    });
    expect(fetchMock.mock.calls[0][1].signal).toBeInstanceOf(AbortSignal);
    expect(fetchMock.mock.calls[1][1].signal).toBeUndefined();
    expect(fetchMock.mock.calls[1][1].body).toBe("{}");
  });
});

describe("the routes /api/external-accounts/*", () => {
  beforeEach(() => {
    fetchMock.mockReset();
    vi.stubEnv("NODE_ENV", "production");
  });
  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it("answer 502, not 500, when the backend is unreachable", async () => {
    fetchMock.mockRejectedValue(new TypeError("fetch failed"));
    expect((await providers(signedIn())).status).toBe(502);
    expect((await list(signedIn())).status).toBe(502);
  });

  it("forward the authentication of the user (the spread of Headers lost it)", async () => {
    fetchMock.mockImplementation(async () => ok());
    await create(signedIn("POST", JSON.stringify({ email: "a@example.test" })));
    await sync(signedIn("POST", "{}"), {
      params: Promise.resolve({ id: "acc-1" }),
    });
    for (const [, init] of fetchMock.mock.calls) {
      const headers = new Headers(init.headers);
      expect(headers.get("Authorization")).toBe("Bearer token-1");
      expect(headers.get("Cookie")).toBe("mfa_session=s1");
      expect(headers.get("x-user-id")).toBe("user-1");
      expect(headers.get("Content-Type")).toBe("application/json");
    }
  });
});
