/**
 * A call of the backend from a proxy route, with the fallback addresses of
 * resolveBackendBaseUrlCandidates (the DNS of the Docker service, #871).
 *
 * The routes /api/external-accounts/* called the backend at one address,
 * without any handling: when that call failed, Next.js answered 500
 * (reimagined-guide#784, #861, #866: "external accounts" and "provider
 * catalogue" answered 500 after every deploy, while /api/compose/send,
 * which tries the fallback addresses since #871, answered 200).
 *
 * The next address is tried only when the call fails before any answer (a
 * name that does not resolve, a connection refused, or the timeout of a
 * GET): an answer of the backend, whatever its status, is returned as it
 * is. Every address failed: 502 backend_unavailable, never a 500, and never
 * an address or a message of the error in the body.
 */
import { resolveBackendBaseUrlCandidates } from "@/lib/proxy-auth";

/** A GET waits this long for the backend before the next address. */
export const BACKEND_GET_TIMEOUT_MS = 5000;

export const BACKEND_UNAVAILABLE = { error: "backend_unavailable" } as const;

export async function fetchBackend(
  path: string,
  init: RequestInit = {}
): Promise<Response> {
  const method = (init.method ?? "GET").toUpperCase();
  for (const base of resolveBackendBaseUrlCandidates()) {
    try {
      return await fetch(`${base}${path}`, {
        ...init,
        cache: "no-store",
        // A GET is safe to send again; a POST or a DELETE is never cut by a
        // timeout, so it is sent again only when it reached no backend.
        ...(method === "GET" || method === "HEAD"
          ? { signal: AbortSignal.timeout(BACKEND_GET_TIMEOUT_MS) }
          : {}),
      });
    } catch {
      // The next address.
    }
  }
  return new Response(JSON.stringify(BACKEND_UNAVAILABLE), {
    status: 502,
    headers: {
      "Content-Type": "application/json",
      "Cache-Control": "no-store",
    },
  });
}
