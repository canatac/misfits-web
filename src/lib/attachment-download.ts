/**
 * Opening and saving a received attachment.
 *
 * A plain link to the attachment has two weaknesses:
 *  - it does not renew the session, so it answers 401 once the access token
 *    has expired in a tab left open;
 *  - on iOS, Firefox can share a downloaded file as its title and its local
 *    `file://` address, which the Files app then saves as a text file.
 * On iOS the bytes are therefore handed to the system share sheet, whose
 * "Save to Files" stores the document itself.
 */
import { refreshSession } from "@/lib/api-client";
import { mailAuthHeaders } from "@/lib/mail-api";
import { isAccessTokenValid, loadSession } from "@/lib/session";
import type { EmailAttachment } from "@/types/email";

/** iPhone, iPod and iPad; iPadOS presents itself as a Mac with a touch screen. */
export function isIOS(nav: Navigator = navigator): boolean {
  return (
    /iPhone|iPad|iPod/.test(nav.userAgent) ||
    (/Macintosh/.test(nav.userAgent) && nav.maxTouchPoints > 1)
  );
}

/** True when a plain link would be refused: the access token has expired. */
export function needsSessionRefresh(): boolean {
  const session = loadSession();
  return session !== null && !isAccessTokenValid(session);
}

/** Follow an attachment link once the session is renewed. */
export async function openWithFreshSession(url: string): Promise<void> {
  await refreshSession();
  window.location.assign(url);
}

/** The link that displays a PDF instead of downloading it. */
export function inlineUrl(downloadUrl: string): string {
  return `${downloadUrl}?disposition=inline`;
}

/** GET with the session's headers; a 401 renews the session once. */
export async function mailFetch(url: string): Promise<Response> {
  const get = () =>
    fetch(url, { headers: mailAuthHeaders(), credentials: "include" });
  const res = await get();
  if (res.status !== 401 || !(await refreshSession())) return res;
  return get();
}

export async function fetchAttachmentFile(
  attachment: EmailAttachment
): Promise<File> {
  if (!attachment.downloadUrl) throw new Error("attachment without a link");
  const res = await mailFetch(attachment.downloadUrl);
  if (!res.ok) {
    throw new Error(`attachment ${attachment.filename}: ${res.status}`);
  }
  // Some senders declare a PDF as application/octet-stream.
  const type =
    attachment.type === "pdf" ? "application/pdf" : attachment.contentType;
  return new File([await res.arrayBuffer()], attachment.filename, { type });
}

export type ShareOutcome = "done" | "needs-tap" | "unsupported";

/**
 * Hand the file to the system share sheet. Safari's engine only allows it
 * shortly after a tap: "needs-tap" means the download outlasted that delay and
 * the file has to be shared from a new tap.
 */
export async function shareFile(file: File): Promise<ShareOutcome> {
  // Only the file: with a title or a text, iOS saves a second, text file.
  const data: ShareData = { files: [file] };
  if (!navigator.canShare?.(data)) return "unsupported";
  try {
    await navigator.share(data);
    return "done";
  } catch (err) {
    const name = (err as { name?: string } | null)?.name;
    if (name === "AbortError") return "done";
    if (name === "NotAllowedError") return "needs-tap";
    throw err;
  }
}
