"use client";

/**
 * Compose page — full-page composer.
 *
 * Routed from the sidebar Compose button or the 'c' keyboard shortcut.
 * Supports ?reply=EMAIL_ID and ?forward=EMAIL_ID query params to pre-fill,
 * and ?draft=EMAIL_ID to resume a draft of the Drafts folder (the link an
 * agent gives after saving one), attachments included.
 */
import { Suspense, useEffect, useMemo, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { NovamailWorkspaceShell } from "@/components/navigation/novamail-workspace-shell";
import { ComposerPanel } from "@/components/mail/composer-panel";
import {
  useComposerStore,
  uid,
  type ComposerPrefill,
} from "@/stores/composer-store";
import { getMockEmailById } from "@/lib/mock-emails";
import type { Recipient } from "@/types/composer";
import type { Email } from "@/types/email";
import { fileAwayDraft, resumeDraft } from "./_lib/resume-draft";

function emailToRecipient(email: string, name?: string): Recipient {
  return {
    id: uid("rcpt"),
    email: email.toLowerCase(),
    name: name && name !== "me" ? name : undefined,
    type: "to",
  };
}

function buildReplyPrefill(email: Email): ComposerPrefill {
  const to: Recipient[] = [
    emailToRecipient(email.from.address, email.from.name),
  ];
  const cc: Recipient[] = (email.cc ?? []).map((a) =>
    emailToRecipient(a.address, a.name)
  );
  // Include other "to" recipients for Reply All flavour if not the sender.
  for (const a of email.to) {
    if (
      a.address !== email.from.address &&
      !to.some((r) => r.email === a.address.toLowerCase())
    ) {
      to.push(emailToRecipient(a.address, a.name));
    }
  }
  const replyDate = new Date(email.date).toLocaleString("en-US", {
    dateStyle: "medium",
    timeStyle: "short",
  });
  const body = `<p></p><blockquote>On ${replyDate}, ${email.from.name} &lt;${email.from.address}&gt; wrote:<br/>${email.body}</blockquote>`;
  return {
    to,
    cc,
    subject: email.subject.startsWith("Re: ")
      ? email.subject
      : `Re: ${email.subject}`,
    body,
    inReplyTo: email.messageId,
    references: [...(email.references ?? []), email.messageId].filter(Boolean),
  };
}

function buildForwardPrefill(email: Email): ComposerPrefill {
  const fwdBody = `<p></p><blockquote>---------- Forwarded message ----------<br/>From: ${email.from.name} &lt;${email.from.address}&gt;<br/>Date: ${new Date(email.date).toLocaleString("en-US", { dateStyle: "medium", timeStyle: "short" })}<br/>Subject: ${email.subject}<br/><br/>${email.body}</blockquote>`;
  return {
    to: [],
    subject: email.subject.startsWith("Fwd: ")
      ? email.subject
      : `Fwd: ${email.subject}`,
    body: fwdBody,
  };
}

function ComposePageContent() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const openComposer = useComposerStore((s) => s.openComposer);
  const closeComposer = useComposerStore((s) => s.closeComposer);
  const composerOpen = useComposerStore((s) => s.composerOpen);
  const prefill = useComposerStore((s) => s.prefill);

  const replyId = searchParams.get("reply");
  const forwardId = searchParams.get("forward");
  const draftId = searchParams.get("draft");
  const loadDraft = useComposerStore((s) => s.loadDraft);
  const sender = useComposerStore((s) => s.from);
  const [draftState, setDraftState] = useState<"loading" | "ready" | "error">(
    "loading"
  );

  const computedPrefill = useMemo<ComposerPrefill | null>(() => {
    if (replyId) {
      const email = getMockEmailById(replyId);
      if (email) return buildReplyPrefill(email);
    }
    if (forwardId) {
      const email = getMockEmailById(forwardId);
      if (email) return buildForwardPrefill(email);
    }
    return null;
  }, [replyId, forwardId]);

  // Open the composer once on mount with the resolved pre-fill (if any).
  useEffect(() => {
    if (draftId) {
      openComposer(null);
      resumeDraft(draftId)
        .then(({ prefill, attachments }) => {
          loadDraft({ ...prefill, attachments });
          setDraftState("ready");
        })
        .catch(() => setDraftState("error"));
      return;
    }
    if (!composerOpen) {
      openComposer(computedPrefill);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <NovamailWorkspaceShell contentClassName="overflow-hidden p-0" fill>
      <div className="mx-auto flex h-full w-full max-w-4xl flex-col p-2 sm:p-4">
        <div className="min-h-0 flex-1 overflow-hidden rounded-2xl border border-[#202024] bg-[#0F0F11]/92 shadow-2xl">
          {/* Its close button (#1373): the composer closed, back to the inbox. */}
          <ComposerPanel
            variant="page"
            className="h-full"
            onClose={() => {
              closeComposer();
              router.push("/mail");
            }}
            onSent={
              draftId
                ? () => void fileAwayDraft(draftId).catch(() => undefined)
                : undefined
            }
          />
        </div>
        {draftId && sender && (
          <p
            className="mt-2 text-xs text-[var(--color-muted-fg)]"
            data-testid="draft-sender"
          >
            Envoyé depuis {sender} : les réponses reviendront dans votre boîte
            avec cette référence.
          </p>
        )}
        {draftId && draftState !== "ready" && (
          <p
            role="status"
            className="mt-2 text-xs text-[var(--color-muted-fg)]"
            data-testid="draft-resume-status"
          >
            {draftState === "loading"
              ? "Chargement du brouillon et de ses pièces jointes…"
              : "Le brouillon n'a pas pu être chargé : il a peut-être déjà été envoyé ou supprimé."}
          </p>
        )}
        {prefill && replyId && (
          <p className="mt-2 text-xs text-[var(--color-muted-fg)]">
            Replying to email {replyId}.
          </p>
        )}
        {prefill && forwardId && (
          <p className="mt-2 text-xs text-[var(--color-muted-fg)]">
            Forwarding email {forwardId}.
          </p>
        )}
      </div>
    </NovamailWorkspaceShell>
  );
}

export default function ComposePage() {
  return (
    <div data-testid="compose-page">
      <Suspense
        fallback={
          <div className="p-8 text-sm text-[var(--color-muted-fg)]">
            Loading composer…
          </div>
        }
      >
        <ComposePageContent />
      </Suspense>
    </div>
  );
}
