"use client";

/**
 * Email View — displays a single email with sanitized HTML body,
 * blocked external images (toggle to load), attachment list, action buttons,
 * and collapsible quoted replies. Plaintext fallback for multipart/alternative.
 */
import { useState, useMemo, useRef, useEffect } from "react";
import { useEmailBodyHydration } from "./hooks/useEmailBodyHydration";
import {
  Paperclip,
  ImageOff,
  ChevronDown,
  MailOpen,
  Search,
  ShieldAlert,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { EmailSenderHeader } from "./email-sender-header";
import { Button } from "@/components/ui/button";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Separator } from "@/components/ui/separator";
import { EmptyState } from "@/components/ui/empty-state";
import { useEmailStore } from "@/stores/email-store";
import { useLabelStore } from "@/stores/label-store";
import { LabelManager } from "@/components/mail/label-manager";
import { SecurityBanner } from "@/components/mail/security-banner";
import { AttachmentCard } from "./attachment-card";
import { useEmailActions } from "@/hooks/useEmailActions";
import { useEmailBody } from "./hooks/useEmailBody";
import { EmailToolbar } from "./email-view/email-toolbar";
import { EmailLabelsBar } from "./email-view/email-labels-bar";
import {
  useImmersiveReading,
  ImmersiveReadingProvider,
} from "./immersive-reading";
import { FindInPage } from "./email-view/find-in-page";
import { useFollowUps, useToggleFollowUp } from "@/hooks/use-follow-ups";
import { UrlWarningBadge } from "./url-warning-badge";
import { UrlPhishingBanner } from "./url-phishing-banner";
import { UrlSafeLink } from "./url-safe-link";
import { useUrlScanSetting } from "@/hooks/useUrlScanSetting";
import { scanUrls, checkUrlReputation } from "@/lib/url-scanner";

interface EmailViewProps {
  className?: string;
}

export function EmailView({ className }: EmailViewProps) {
  const emails = useEmailStore((s) => s.emails);
  const selectedEmailId = useEmailStore((s) => s.selectedEmailId);

  const labels = useLabelStore((s) => s.labels);
  const assignments = useLabelStore((s) => s.assignments);
  const assignLabelToEmail = useLabelStore((s) => s.assignLabelToEmail);
  const removeLabelFromEmail = useLabelStore((s) => s.removeLabelFromEmail);
  const [labelManagerOpen, setLabelManagerOpen] = useState(false);
  const { isActive: isReadingActive, toggleImmersive: toggleReadingMode } =
    useImmersiveReading();
  const contentRef = useRef<HTMLDivElement>(null);
  const [findOpen, setFindOpen] = useState(false);
  const bodyRef = useRef<HTMLDivElement>(null);

  const { urlScanEnabled, toggleUrlScan } = useUrlScanSetting();

  const { followUps } = useFollowUps();
  const toggleFollowUp = useToggleFollowUp();

  // Cmd+F / Ctrl+F opens find bar
  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key === "f") {
        e.preventDefault();
        setFindOpen(true);
      }
    };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, []);

  const email = useMemo(
    () => emails.find((e) => e.id === selectedEmailId) ?? null,
    [emails, selectedEmailId]
  );

  const isFollowUp = useMemo(
    () => !!email && followUps.some((fu) => fu.emailId === email.id),
    [followUps, email]
  );

  useEmailBodyHydration(email);

  const emailLabelIds = useMemo(() => {
    if (!email) return [];
    return Array.from(
      new Set([...email.labels, ...(assignments[email.id] ?? [])])
    );
  }, [email, assignments]);

  const {
    loadImages,
    setLoadImages,
    showQuoted,
    setShowQuoted,
    hasQuoted,
    processedBody,
  } = useEmailBody(email, isReadingActive);

  const {
    handleReply,
    handleReplyAll,
    handleForward,
    handleToggleStar,
    handleArchive,
    handleDelete,
    handleMarkUnread,
    handleHermesSummarize,
    handleHermesReplyDraft,
    handleHermesTranslate,
    handleHermesTodos,
  } = useEmailActions(email);

  // URL reputation scan (AC2/AC3). The scan always runs, whatever the user
  // setting: AC3 requires the badge to be present for a suspicious URL
  // "whatever the user setting". Only the scan-dependent banner and the
  // safe-link list (AC5) are gated on urlScanEnabled.
  const urlResults = useMemo(() => {
    if (!email) return [];
    return scanUrls(email.body, email.bodyType);
  }, [email]);

  const suspiciousUrlCount = useMemo(
    () => urlResults.filter((r) => r.isSuspicious).length,
    [urlResults]
  );

  // AC4: the warning shown after a click on a suspicious link of the body.
  const [blockedUrl, setBlockedUrl] = useState<string | null>(null);
  const blockedReputation = blockedUrl ? checkUrlReputation(blockedUrl) : null;

  function handleBodyClick(e: React.MouseEvent) {
    const target = e.target as HTMLElement;
    if (target.classList.contains("quoted-collapsed")) {
      setShowQuoted(true);
    }
    if (target.tagName === "A") {
      const href = target.getAttribute("href");
      if (href && href.startsWith("http")) {
        const reputation = checkUrlReputation(href);
        if (reputation.isSuspicious) {
          // AC4: intercept the navigation and offer to continue.
          e.preventDefault();
          setBlockedUrl(href);
          return;
        }
        e.preventDefault();
        window.open(href, "_blank", "noopener,noreferrer");
      }
    }
  }

  if (!email) {
    return (
      <div
        className={cn(
          "flex h-full items-center justify-center bg-[var(--color-bg)]",
          className
        )}
        data-testid="email-view-empty"
      >
        <EmptyState
          icon={MailOpen}
          title="No email selected"
          description="Select an email from the list to read it here."
          size="lg"
        />
      </div>
    );
  }

  return (
    <div
      className={cn(
        "flex h-full flex-col bg-[#0A0A0B] text-[#E0E0E0]",
        className
      )}
      data-testid="email-view"
    >
      <EmailToolbar
        isStarred={email.isStarred}
        isFollowUp={isFollowUp}
        onArchive={handleArchive}
        onDelete={handleDelete}
        onMarkUnread={handleMarkUnread}
        onReply={handleReply}
        onReplyAll={handleReplyAll}
        onForward={handleForward}
        onToggleStar={handleToggleStar}
        onToggleFollowUp={() => toggleFollowUp.mutate(email.id)}
        onHermesSummarize={handleHermesSummarize}
        onHermesReplyDraft={handleHermesReplyDraft}
        onHermesTranslate={handleHermesTranslate}
        onHermesTodos={handleHermesTodos}
        onFindInPage={() => setFindOpen(true)}
        isReadingActive={isReadingActive}
        onToggleReadingMode={toggleReadingMode}
      />

      <ImmersiveReadingProvider contentRef={contentRef}>
      <ScrollArea className="min-h-0 flex-1">
        <div ref={contentRef} className="mx-auto max-w-3xl p-4 sm:p-6">
          <EmailLabelsBar
            emailId={email.id}
            subject={email.subject}
            emailLabelIds={emailLabelIds}
            labels={labels}
            onAssign={assignLabelToEmail}
            onRemove={removeLabelFromEmail}
            onOpenManager={() => setLabelManagerOpen(true)}
          />

          <EmailSenderHeader email={email} />

          <Separator className="mb-4" />

          <SecurityBanner
            result={{
              emailId: email.id,
              threatLevel: "safe",
              score: 0,
              reasons: [],
              indicators: [],
              suspiciousLinks: [],
              headers: {
                spf: "none",
                dkim: "none",
                dmarc: "none",
                details: [],
              },
              scannedAt: new Date().toISOString(),
              aiAssisted: false,
            }}
            emailId={email.id}
          />

          {/* AC5: user setting to enable/disable the URL scan */}
          <div className="mb-3 flex items-center gap-2 text-sm text-[var(--color-muted-fg)]">
            <ShieldAlert className="h-4 w-4" aria-hidden="true" />
            <span>URL scan</span>
            <Button
              size="sm"
              variant={urlScanEnabled ? "outline" : "ghost"}
              onClick={toggleUrlScan}
              aria-pressed={urlScanEnabled}
              className="ml-auto"
            >
              {urlScanEnabled ? "Enabled" : "Disabled"}
            </Button>
          </div>

          {/* AC3: badge visible in the email view when suspicious URLs are found.
              Always rendered when a suspicious URL is found: the criterion does
              not condition it on the user setting. */}
          {suspiciousUrlCount > 0 && (
            <div className="mb-3">
              <UrlWarningBadge suspiciousCount={suspiciousUrlCount} />
            </div>
          )}

          {/* AC5: warning banner, hidden when the scan is disabled */}
          {urlScanEnabled && (
            <UrlPhishingBanner
              body={email.body}
              bodyType={email.bodyType}
            />
          )}

          {!loadImages && email.bodyType === "html" && (
            <div className="mb-3 flex items-center gap-2 rounded-[var(--radius-md)] border border-[var(--color-border)] bg-[var(--color-muted)] px-3 py-2">
              <ImageOff className="h-4 w-4 text-[var(--color-muted-fg)]" />
              <span className="text-sm text-[var(--color-muted-fg)]">
                Images are blocked for privacy
              </span>
              <Button
                size="sm"
                variant="ghost"
                onClick={() => setLoadImages(true)}
                className="ml-auto"
              >
                Load images
              </Button>
            </div>
          )}

          <div
            ref={bodyRef}
            className="prose-mail text-[var(--color-fg)]"
            // biome-ignore lint: HTML is sanitized via DOMPurify above
            dangerouslySetInnerHTML={{ __html: processedBody }}
            onClick={handleBodyClick}
            data-testid="email-body"
          />

          {/* AC4: warning shown after a click on a suspicious link of the body.
              The navigation was prevented; the user may proceed anyway. */}
          {blockedReputation && blockedUrl && (
            <div
              role="alertdialog"
              aria-modal="true"
              aria-labelledby="email-view-warning-title"
              aria-describedby="email-view-warning-description"
              className="mt-4 rounded-[var(--radius-md)] border border-amber-500/50 bg-amber-500/10 p-4"
              data-testid="email-view-warning"
            >
              <h2
                id="email-view-warning-title"
                className="text-base font-semibold text-amber-300"
              >
                Suspicious Link Warning
              </h2>
              <div
                id="email-view-warning-description"
                className="mt-2 text-sm text-amber-200"
              >
                <p>
                  This link appears to be suspicious:{" "}
                  <span className="font-mono text-xs">
                    {blockedReputation.domain}
                  </span>
                </p>
                <ul className="mt-2 list-disc pl-5">
                  {blockedReputation.reasons.map((r) => (
                    <li key={r}>{r}</li>
                  ))}
                </ul>
                <p className="mt-2">Are you sure you want to continue?</p>
              </div>
              <div className="mt-4 flex justify-end gap-2">
                <Button variant="outline" onClick={() => setBlockedUrl(null)}>
                  Cancel
                </Button>
                <Button
                  variant="destructive"
                  onClick={() => {
                    setBlockedUrl(null);
                    window.open(blockedUrl, "_blank", "noopener,noreferrer");
                  }}
                >
                  Proceed anyway
                </Button>
              </div>
            </div>
          )}

          {/* AC5: suspicious links of the body, rendered as safe links. Hidden
              when the scan is disabled. */}
          {urlScanEnabled && (
            <div className="mt-4 space-y-2" data-testid="email-body-safe-links">
              {urlResults
                .filter((r) => r.isSuspicious)
                .map((r) => (
                  <div key={r.url} className="text-sm">
                    <span className="mr-2 text-[var(--color-muted-fg)]">
                      Link in this email:
                    </span>
                    <UrlSafeLink href={r.url}>{r.url}</UrlSafeLink>
                  </div>
                ))}
            </div>
          )}

          {hasQuoted && !showQuoted && (
            <button
              onClick={() => setShowQuoted(true)}
              className="mt-4 flex items-center gap-1 text-sm text-[var(--color-brand-500)] hover:underline"
            >
              <ChevronDown className="h-3.5 w-3.5" />
              Show quoted text
            </button>
          )}
          {hasQuoted && showQuoted && (
            <button
              onClick={() => setShowQuoted(false)}
              className="mt-4 flex items-center gap-1 text-sm text-[var(--color-brand-500)] hover:underline"
            >
              <ChevronDown className="h-3.5 w-3.5 rotate-180" />
              Hide quoted text
            </button>
          )}

          {email.attachments.length > 0 && (
            <div className="mt-6" data-testid="email-attachments">
              <div className="mb-3 flex items-center gap-2 text-sm font-medium text-[var(--color-fg)]">
                <Paperclip className="h-4 w-4" />
                {email.attachments.length}{" "}
                {email.attachments.length === 1 ? "Attachment" : "Attachments"}
              </div>
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                {email.attachments.map((att) => (
                  <AttachmentCard key={att.id} attachment={att} />
                ))}
              </div>
            </div>
          )}
        </div>
      </ScrollArea>
      </ImmersiveReadingProvider>

      <FindInPage
        bodyRef={bodyRef}
        open={findOpen}
        onClose={() => setFindOpen(false)}
      />

      <LabelManager
        open={labelManagerOpen}
        onOpenChange={setLabelManagerOpen}
      />
    </div>
  );
}
