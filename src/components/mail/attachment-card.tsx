/**
 * AttachmentCard — extracted from email-view (Sprint 13).
 */
import { useState, type MouseEvent } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { File as FileIcon } from "lucide-react";
import type { EmailAttachment } from "@/types/email";
import {
  fetchAttachmentFile,
  inlineUrl,
  isIOS,
  needsSessionRefresh,
  openWithFreshSession,
  shareFile,
} from "@/lib/attachment-download";
import { ATTACHMENT_ICONS, formatFileSize } from "./email-view-utils";

/** A link followed as is, or after renewing an expired session. */
function followLink(event: MouseEvent, url: string) {
  if (!needsSessionRefresh()) return;
  event.preventDefault();
  void openWithFreshSession(url);
}

/** iOS: save the document through the system share sheet. */
function SaveButton({ attachment }: { attachment: EmailAttachment }) {
  const [loading, setLoading] = useState(false);
  const [ready, setReady] = useState<File | null>(null);

  const save = async () => {
    setLoading(true);
    try {
      const file = ready ?? (await fetchAttachmentFile(attachment));
      const outcome = await shareFile(file);
      setReady(outcome === "needs-tap" ? file : null);
      if (outcome === "unsupported" && attachment.downloadUrl) {
        window.location.assign(attachment.downloadUrl);
      }
    } catch {
      toast.error(`Could not download ${attachment.filename}`);
    } finally {
      setLoading(false);
    }
  };

  return (
    <Button
      variant="ghost"
      size="sm"
      loading={loading}
      onClick={() => void save()}
      aria-label={`Save ${attachment.filename}`}
    >
      {ready ? "Ready, tap to save" : "Save"}
    </Button>
  );
}

export function AttachmentCard({ attachment }: { attachment: EmailAttachment }) {
  const Icon = ATTACHMENT_ICONS[attachment.type] ?? FileIcon;
  const { downloadUrl, filename } = attachment;
  const ios = isIOS();
  return (
    <div className="flex items-center gap-3 rounded-[var(--radius-md)] border border-[var(--color-border)] bg-[var(--color-card)] p-3 transition-colors hover:bg-[var(--color-muted)]">
      <div className="flex h-10 w-10 items-center justify-center rounded-[var(--radius-md)] bg-[var(--color-muted)]">
        <Icon className="h-5 w-5 text-[var(--color-muted-fg)]" />
      </div>
      <div className="flex min-w-0 flex-1 flex-col">
        <span className="truncate text-sm font-medium text-[var(--color-fg)]">
          {filename}
        </span>
        <span className="text-xs text-[var(--color-muted-fg)]">
          {formatFileSize(attachment.size)} · {attachment.type.toUpperCase()}
        </span>
      </div>
      {ios && downloadUrl && attachment.type === "pdf" && (
        <Button variant="ghost" size="sm" asChild>
          <a
            href={inlineUrl(downloadUrl)}
            target="_blank"
            rel="noopener"
            onClick={(e) => followLink(e, inlineUrl(downloadUrl))}
            aria-label={`Open ${filename}`}
          >
            Open
          </a>
        </Button>
      )}
      {ios && downloadUrl ? (
        <SaveButton attachment={attachment} />
      ) : (
        <Button variant="ghost" size="sm" asChild>
          <a
            href={downloadUrl ?? "#"}
            download={filename}
            onClick={(e) => downloadUrl && followLink(e, downloadUrl)}
            aria-label={`Download ${filename}`}
          >
            Download
          </a>
        </Button>
      )}
    </div>
  );
}
