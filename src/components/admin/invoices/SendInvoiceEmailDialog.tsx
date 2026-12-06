import { useState } from "react";
import { EnvelopeSimple as Mail } from "@phosphor-icons/react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Field } from "../shared";
import { sendInvoiceEmail, type Invoice } from "@/lib/invoices";

type InvoiceSummary = Pick<Invoice, "id" | "invoice_number" | "client_name" | "client_email" | "business_name">;

export function SendInvoiceEmailDialog({ invoice, iconOnly = false, disabled = false }: { invoice: InvoiceSummary; iconOnly?: boolean; disabled?: boolean }) {
  const [open, setOpen] = useState(false);
  const [recipientEmail, setRecipientEmail] = useState(invoice.client_email || "");
  const [subject, setSubject] = useState(`Invoice ${invoice.invoice_number} from ${invoice.business_name || "us"}`);
  const [message, setMessage] = useState(
    `Hi ${invoice.client_name || "there"}, please find attached your invoice ${invoice.invoice_number} from ${invoice.business_name || "us"}. Thank you!`,
  );
  const [sending, setSending] = useState(false);

  async function handleSend() {
    if (sending) return;
    if (!recipientEmail.includes("@")) {
      toast.error("Enter a valid recipient email.");
      return;
    }
    setSending(true);
    try {
      await sendInvoiceEmail({ invoiceId: invoice.id, recipientEmail, subject, message });
      toast.success("Invoice emailed.");
      setOpen(false);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not send this invoice email.");
    } finally {
      setSending(false);
    }
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        {iconOnly ? (
          <Button type="button" variant="ghost" size="icon" aria-label="Send via email" disabled={disabled}>
            <Mail className="size-4" />
          </Button>
        ) : (
          <Button type="button" variant="outline" disabled={disabled}>
            <Mail className="mr-2 size-4" />
            Send via email
          </Button>
        )}
      </DialogTrigger>
      <DialogContent className="max-h-[90dvh] w-[calc(100%-2rem)] overflow-y-auto rounded-lg">
        <DialogHeader>
          <DialogTitle>Email this invoice</DialogTitle>
          <DialogDescription>Sends the PDF as an attachment, exactly as it looks in the preview.</DialogDescription>
        </DialogHeader>
        <div className="space-y-4">
          <Field label="Recipient email">
            <Input type="email" value={recipientEmail} onChange={(e) => setRecipientEmail(e.target.value)} placeholder="client@example.com" />
          </Field>
          <Field label="Subject">
            <Input value={subject} onChange={(e) => setSubject(e.target.value)} />
          </Field>
          <Field label="Message">
            <Textarea rows={4} value={message} onChange={(e) => setMessage(e.target.value)} />
          </Field>
        </div>
        <DialogFooter>
          <Button type="button" variant="outline" onClick={() => setOpen(false)} disabled={sending}>Cancel</Button>
          <Button type="button" onClick={() => void handleSend()} disabled={sending}>{sending ? "Sending…" : "Send"}</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
