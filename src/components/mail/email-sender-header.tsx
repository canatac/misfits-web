// email-sender-header.tsx — Section header d'un email (avatar + from + to + cc + date).
// Extrait de email-view.tsx (refactor architecte) pour clean code:
// - Composant pur, sans état, sans effet
// - Testable isolément
// - Contient l'affichage du sender + destinataires + date

import React from "react";
import { formatFullDate } from "./email-view-utils";
import { BimiLogo } from "./bimi-logo";
import { parseBimiHeaders } from "@/lib/bimi";

type MailRecipient = { name: string; address?: string };
type MailSender = { name: string; address: string };
interface EmailSenderHeaderProps {
  email: {
    from: MailSender;
    to: MailRecipient[];
    cc?: MailRecipient[];
    date: string;
    headers?: Record<string, string>;
  };
}

export function EmailSenderHeader({ email }: EmailSenderHeaderProps) {
  return (
    <div className="mb-4 flex items-start gap-3">
      <BimiLogo
        senderName={email.from.name}
        bimi={parseBimiHeaders(email.headers || {})}
      />
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-baseline gap-x-2">
          <span className="font-medium text-[var(--color-fg)]">
            {email.from.name}
          </span>
          <span className="min-w-0 text-sm break-words text-[var(--color-muted-fg)]">
            &lt;{email.from.address}&gt;
          </span>
        </div>
        <div className="text-sm text-[var(--color-muted-fg)]">
          to{" "}
          {email.to.map((r: { name: string }, i: number) => (
            <span key={i}>
              {i > 0 && ", "}
              {r.name}
            </span>
          ))}
          {email.cc && email.cc.length > 0 && (
            <>
              {" · cc "}
              {email.cc.map((r: { name: string }, i: number) => (
                <span key={i}>
                  {i > 0 && ", "}
                  {r.name}
                </span>
              ))}
            </>
          )}
        </div>
        {/* Under the sender on a phone, beside it on a wide screen. */}
        <div className="text-sm text-[var(--color-muted-fg)] lg:hidden">
          {formatFullDate(email.date)}
        </div>
      </div>
      <span className="hidden shrink-0 text-sm text-[var(--color-muted-fg)] lg:block">
        {formatFullDate(email.date)}
      </span>
    </div>
  );
}
