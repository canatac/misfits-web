import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("@/lib/api-client", () => ({
  apiClient: { get: vi.fn(), post: vi.fn() },
}));

import { apiClient } from "@/lib/api-client";
import {
  draftToPrefill,
  fileAwayDraft,
  resumeDraft,
  taggedSender,
  textToHtml,
  type DraftEmail,
} from "../resume-draft";

const draft: DraftEmail = {
  id: "d1",
  to: [{ name: "Marie", address: "Marie@Example.org" }],
  cc: [{ address: "team@example.org" }],
  subject: "Devis",
  body: "Bonjour,<br>\nCi-joint.",
  bodyType: "html",
  inReplyTo: "<abc@example.org>",
  attachments: [
    {
      id: "att-0",
      filename: "devis.pdf",
      contentType: "application/pdf",
      size: 8,
      downloadUrl: "/api/emails/d1/attachments/att-0",
    },
  ],
};

describe("resume a draft in the composer", () => {
  const fetchMock = vi.fn();
  beforeEach(() => {
    vi.clearAllMocks();
    vi.stubGlobal("fetch", fetchMock);
  });
  afterEach(() => vi.unstubAllGlobals());

  it("keeps recipients, copies, subject, body and thread", () => {
    const p = draftToPrefill(draft);
    expect(p.to?.map((r) => [r.email, r.name, r.type])).toEqual([
      ["marie@example.org", "Marie", "to"],
    ]);
    expect(p.cc?.map((r) => [r.email, r.type])).toEqual([
      ["team@example.org", "cc"],
    ]);
    expect(p.subject).toBe("Devis");
    expect(p.body).toBe(draft.body);
    expect(p.inReplyTo).toBe("<abc@example.org>");
  });

  it("keeps the sender only when it carries a reference", () => {
    expect(taggedSender("alice+F2026-118@example.org")).toBe(
      "alice+F2026-118@example.org"
    );
    expect(taggedSender("alice@example.org")).toBeUndefined();
    expect(taggedSender(undefined)).toBeUndefined();
    const from = { address: "alice+F2026-118@example.org" };
    expect(draftToPrefill({ ...draft, from }).from).toBe(from.address);
    expect(draftToPrefill(draft).from).toBeUndefined();
  });

  it("turns a plain text body into HTML", () => {
    expect(textToHtml("a < b\nc & d")).toBe("a &lt; b<br>c &amp; d");
    expect(
      draftToPrefill({ ...draft, body: "x\ny", bodyType: "text" }).body
    ).toBe("x<br>y");
  });

  it("downloads the attachments as files ready to send", async () => {
    vi.mocked(apiClient.get).mockResolvedValue(draft);
    fetchMock.mockResolvedValue(new Response("%PDF-1.7", { status: 200 }));
    const { prefill, attachments } = await resumeDraft("d1");
    expect(apiClient.get).toHaveBeenCalledWith("/emails/d1");
    expect(fetchMock.mock.calls[0]![0]).toBe(
      "/api/emails/d1/attachments/att-0"
    );
    expect(prefill.subject).toBe("Devis");
    expect(attachments).toHaveLength(1);
    const a = attachments[0]!;
    expect([a.filename, a.contentType, a.size, a.status]).toEqual([
      "devis.pdf",
      "application/pdf",
      8,
      "done",
    ]);
    const text = await new Promise<string>((resolve) => {
      const reader = new FileReader();
      reader.onload = () => resolve(String(reader.result));
      reader.readAsText(a.file!);
    });
    expect(text).toBe("%PDF-1.7");
  });

  it("fails when an attachment cannot be downloaded", async () => {
    vi.mocked(apiClient.get).mockResolvedValue(draft);
    fetchMock.mockResolvedValue(new Response("", { status: 404 }));
    await expect(resumeDraft("d1")).rejects.toThrow("devis.pdf");
  });

  it("files the draft away once sent", async () => {
    vi.mocked(apiClient.post).mockResolvedValue({});
    await fileAwayDraft("d 1");
    expect(apiClient.post).toHaveBeenCalledWith("/emails/d%201/action", {
      action: "trash",
    });
  });
});
