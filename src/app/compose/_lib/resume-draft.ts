/**
 * Resume a draft of the Drafts folder in the composer (`/compose?draft=ID`):
 * the link an agent gives after saving a draft with `create_draft`
 * (reimagined-guide agent API). Recipients, subject, body, thread and
 * attachments come back, so the person checks the message and sends it.
 */
import { apiClient } from "@/lib/api-client";
import { mailAuthHeaders } from "@/lib/mail-api";
import { uid, type ComposerPrefill } from "@/stores/composer-store";
import type { Attachment, Recipient, RecipientType } from "@/types/composer";

interface Address {
  name?: string;
  address: string;
}

export interface DraftEmail {
  id: string;
  from?: Address;
  to: Address[];
  cc?: Address[];
  subject: string;
  body: string;
  bodyType?: "text" | "html";
  inReplyTo?: string;
  attachments?: {
    id: string;
    filename: string;
    contentType?: string;
    size?: number;
    downloadUrl: string;
  }[];
}

export interface ResumedDraft {
  prefill: ComposerPrefill;
  attachments: Attachment[];
}

function recipients(
  list: Address[] | undefined,
  type: RecipientType
): Recipient[] {
  return (list ?? [])
    .filter((a) => a.address?.trim())
    .map((a) => ({
      id: uid("rcpt"),
      email: a.address.trim().toLowerCase(),
      name: a.name && a.name !== a.address ? a.name : undefined,
      type,
    }));
}

/** A plain text body as the HTML the composer edits. */
export function textToHtml(text: string): string {
  return text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/\r?\n/g, "<br>");
}

/** The sender, kept only when tagged (`name+REF@domain`, see replyTag). */
export function taggedSender(address: string | undefined): string | undefined {
  const local = address?.split("@")[0] ?? "";
  return local.includes("+") ? address : undefined;
}

export function draftToPrefill(email: DraftEmail): ComposerPrefill {
  return {
    from: taggedSender(email.from?.address),
    to: recipients(email.to, "to"),
    cc: recipients(email.cc, "cc"),
    subject: email.subject ?? "",
    body:
      email.bodyType === "text"
        ? textToHtml(email.body ?? "")
        : (email.body ?? ""),
    inReplyTo: email.inReplyTo,
  };
}

async function download(
  att: NonNullable<DraftEmail["attachments"]>[number]
): Promise<Attachment> {
  const res = await fetch(att.downloadUrl, {
    headers: mailAuthHeaders(),
    credentials: "include",
  });
  if (!res.ok) throw new Error(`attachment ${att.filename}: ${res.status}`);
  const bytes = await res.arrayBuffer();
  const contentType =
    att.contentType ||
    res.headers.get("content-type") ||
    "application/octet-stream";
  const file = new File([bytes], att.filename, { type: contentType });
  return {
    id: uid("att"),
    filename: att.filename,
    contentType,
    size: file.size,
    progress: 100,
    status: "done",
    file,
  };
}

/** The draft `id` with its attachments, ready for the composer. */
export async function resumeDraft(id: string): Promise<ResumedDraft> {
  const email = await apiClient.get<DraftEmail>(
    `/emails/${encodeURIComponent(id)}`
  );
  const attachments = await Promise.all(
    (email.attachments ?? []).map(download)
  );
  return { prefill: draftToPrefill(email), attachments };
}

/** Once sent, the draft leaves the Drafts folder (to the trash). */
export function fileAwayDraft(id: string): Promise<unknown> {
  return apiClient.post(`/emails/${encodeURIComponent(id)}/action`, {
    action: "trash",
  });
}
