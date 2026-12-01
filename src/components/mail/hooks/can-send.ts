/**
 * When the composer may send (misfits-web#1373; decision of the operator of
 * 28/11/2026, misfits-web#1308): a recipient at least, every recipient
 * valid, no send under way. The subject may be empty: the API sends it as
 * « (sans objet) » (reimagined-guide#867), as the usual mail clients do.
 */
export function canSendDraft(input: {
  recipients: number;
  invalidRecipients: number;
  isSending: boolean;
}): boolean {
  return input.recipients > 0 && input.invalidRecipients === 0 && !input.isSending;
}
