export const DEFAULT_INVOICE_TERMS = [
  "Payment. Pay by the due date shown on the invoice using the listed payment method. Raise billing questions promptly. We may pause work on overdue balances after notice.",
  "Scope. The approved proposal or written agreement defines deliverables, milestones, and fees. Work outside that scope requires written approval and may change the fee and schedule.",
  "Revisions. Included revisions follow the agreed scope. Consolidate feedback through one point of contact. Additional revisions or changes after approval may be billed separately.",
  "Client responsibilities. Provide timely access, materials, decisions, and approvals. Confirm that you have permission to use any materials you supply.",
  "Delays. Timelines depend on approvals, access, and third-party services. If a dependency changes, we will communicate any impact on delivery.",
  "Cancellation. Notify us in writing. Charges for completed work and approved non-refundable commitments follow the project agreement.",
  "Intellectual property. Ownership and licenses follow the written agreement. Unless agreed otherwise, delivery of final work is subject to payment. Third-party assets remain subject to their own licenses.",
  "Confidentiality. Both parties should protect non-public information and use it only to deliver or receive the agreed services.",
  "Third-party platforms. Hosting, ad platforms, and automation providers may change their terms, pricing, or availability. Campaign and platform outcomes are not guaranteed.",
  "Delivery and acceptance. Review final deliverables against the agreed scope and report discrepancies within the review period in the project agreement.",
].join("\n\n");

export function resolveInvoiceTerms(text?: string | null) {
  return text?.trim() || DEFAULT_INVOICE_TERMS;
}
