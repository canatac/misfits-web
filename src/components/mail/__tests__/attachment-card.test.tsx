import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { AttachmentCard } from "@/components/mail/attachment-card";
import { isIOS, mailFetch } from "@/lib/attachment-download";
import type { EmailAttachment } from "@/types/email";

const refreshSession = vi.hoisted(() => vi.fn());
vi.mock("@/lib/api-client", () => ({ refreshSession }));
const toastError = vi.hoisted(() => vi.fn());
vi.mock("sonner", () => ({ toast: { error: toastError } }));

const FIREFOX_IOS =
  "Mozilla/5.0 (iPhone; CPU iPhone OS 26_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) FxiOS/146.0 Mobile/15E148 Safari/604.1";

const pdf: EmailAttachment = {
  id: "att-0",
  filename: "Relevé.pdf",
  contentType: "application/octet-stream",
  size: 4,
  type: "pdf",
  downloadUrl: "/api/emails/m1/attachments/att-0",
};

const share = vi.fn();
const fetchMock = vi.fn();

function onDevice(userAgent: string) {
  vi.stubGlobal("navigator", {
    userAgent,
    maxTouchPoints: 5,
    canShare: () => true,
    share,
  });
}

beforeEach(() => {
  fetchMock.mockImplementation(async () => new Response("%PDF"));
  vi.stubGlobal("fetch", fetchMock);
});

afterEach(() => {
  vi.unstubAllGlobals();
  vi.resetAllMocks();
});

describe("AttachmentCard on iOS", () => {
  beforeEach(() => onDevice(FIREFOX_IOS));

  it("saves the document itself, with no title that iOS would save as text", async () => {
    render(<AttachmentCard attachment={pdf} />);
    fireEvent.click(screen.getByRole("button", { name: "Save Relevé.pdf" }));
    await waitFor(() => expect(share).toHaveBeenCalledTimes(1));
    const data = share.mock.calls[0][0] as ShareData;
    expect(Object.keys(data)).toEqual(["files"]);
    const file = data.files![0];
    expect(file.name).toBe("Relevé.pdf");
    expect(file.type).toBe("application/pdf");
    expect(file.size).toBe(4);
  });

  it("asks for a second tap when the download outlasted the first one", async () => {
    share.mockRejectedValueOnce(new DOMException("", "NotAllowedError"));
    render(<AttachmentCard attachment={pdf} />);
    fireEvent.click(screen.getByRole("button", { name: "Save Relevé.pdf" }));
    fireEvent.click(await screen.findByText("Ready, tap to save"));
    await waitFor(() => expect(share).toHaveBeenCalledTimes(2));
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it("says so when the attachment cannot be fetched, and shares nothing", async () => {
    fetchMock.mockImplementation(async () => new Response("{}", { status: 404 }));
    render(<AttachmentCard attachment={pdf} />);
    fireEvent.click(screen.getByRole("button", { name: "Save Relevé.pdf" }));
    await waitFor(() => expect(toastError).toHaveBeenCalled());
    expect(share).not.toHaveBeenCalled();
  });

  it("opens a PDF for display", () => {
    render(<AttachmentCard attachment={pdf} />);
    expect(
      screen.getByRole("link", { name: "Open Relevé.pdf" }).getAttribute("href")
    ).toBe("/api/emails/m1/attachments/att-0?disposition=inline");
  });
});

describe("AttachmentCard elsewhere", () => {
  it("keeps the download link", () => {
    onDevice("Mozilla/5.0 (X11; Linux x86_64; rv:146.0) Gecko/20100101 Firefox/146.0");
    render(<AttachmentCard attachment={pdf} />);
    const link = screen.getByRole("link", { name: "Download Relevé.pdf" });
    expect(link.getAttribute("href")).toBe(pdf.downloadUrl);
    expect(screen.queryByRole("button")).toBeNull();
  });
});

describe("mailFetch", () => {
  it("renews an expired session once, then asks again", async () => {
    fetchMock.mockImplementationOnce(async () => new Response("", { status: 401 }));
    refreshSession.mockResolvedValueOnce("new-token");
    expect((await mailFetch("/x")).status).toBe(200);
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });

  it("gives the 401 back when the session cannot be renewed", async () => {
    fetchMock.mockImplementation(async () => new Response("", { status: 401 }));
    refreshSession.mockResolvedValueOnce(null);
    expect((await mailFetch("/x")).status).toBe(401);
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });
});

describe("isIOS", () => {
  const nav = (userAgent: string, maxTouchPoints: number) =>
    ({ userAgent, maxTouchPoints }) as Navigator;
  it("recognises an iPad that presents itself as a Mac", () => {
    expect(isIOS(nav(FIREFOX_IOS, 5))).toBe(true);
    expect(isIOS(nav("Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7)", 5))).toBe(true);
    expect(isIOS(nav("Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7)", 0))).toBe(false);
  });
});
