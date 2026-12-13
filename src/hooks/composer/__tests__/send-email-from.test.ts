import { afterEach, describe, expect, it, vi } from "vitest";
import { sendEmailRequest } from "../send-email";
import type { ComposeDraft } from "@/types/composer";

const draft: ComposeDraft = {
  id: "d1",
  to: [{ id: "r1", email: "marie@example.org", type: "to" }],
  cc: [],
  bcc: [],
  subject: "Facture",
  body: "Bonjour",
  attachments: [],
  signature: null,
  createdAt: "2026-12-12T00:00:00Z",
  updatedAt: "2026-12-12T00:00:00Z",
};

function sentBody(fetchMock: ReturnType<typeof vi.fn>) {
  return JSON.parse(String(fetchMock.mock.calls[0]![1].body));
}

describe("the sender of a send", () => {
  afterEach(() => vi.unstubAllGlobals());

  it("is left to the server by default", async () => {
    const fetchMock = vi.fn(async () => new Response("{}", { status: 200 }));
    vi.stubGlobal("fetch", fetchMock);
    await sendEmailRequest(draft);
    expect(sentBody(fetchMock)).not.toHaveProperty("from");
  });

  it("is the tagged address a resumed draft carries", async () => {
    const fetchMock = vi.fn(async () => new Response("{}", { status: 200 }));
    vi.stubGlobal("fetch", fetchMock);
    await sendEmailRequest({ ...draft, from: "alice+F2026-118@example.org" });
    expect(sentBody(fetchMock).from).toBe("alice+F2026-118@example.org");
  });
});
