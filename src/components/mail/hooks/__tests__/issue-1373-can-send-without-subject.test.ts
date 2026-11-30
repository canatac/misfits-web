/**
 * misfits-web#1373: Envoyer stayed disabled without a subject. Decision of the
 * operator of 28/11/2026 (#1308): send anyway; the API sends « (sans objet) »
 * (reimagined-guide#867).
 */
import { describe, expect, it } from "vitest";
import { canSendDraft } from "../can-send";

describe("the composer may send without a subject (#1373)", () => {
  it("AC1: a valid recipient is enough, the subject may be empty", () => {
    expect(canSendDraft({ recipients: 1, invalidRecipients: 0, isSending: false })).toBe(true);
  });

  it("AC2: never without a recipient, with an invalid one, nor during a send", () => {
    expect(canSendDraft({ recipients: 0, invalidRecipients: 0, isSending: false })).toBe(false);
    expect(canSendDraft({ recipients: 2, invalidRecipients: 1, isSending: false })).toBe(false);
    expect(canSendDraft({ recipients: 1, invalidRecipients: 0, isSending: true })).toBe(false);
  });
});
