import { DownloadSimple as Download } from "@phosphor-icons/react";
import { useRef, useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import type { Invoice } from "@/lib/invoices";
import type { InvoiceTerms } from "./InvoiceDocument";
import { renderInvoiceBlob } from "./render-invoice-blob";

export function InvoiceDownloadButton({
  invoice,
  termsAndConditions,
  variant = "default",
  iconOnly = false,
}: {
  invoice: Partial<Invoice> & { logoUrl?: string | undefined; clientLogoUrl?: string | undefined };
  termsAndConditions?: InvoiceTerms | undefined;
  variant?: "default" | "outline" | "ghost";
  iconOnly?: boolean;
}) {
  const active = useRef(false);
  const [loading, setLoading] = useState(false);
  async function download() {
    if (active.current) return;
    active.current = true;
    setLoading(true);
    try {
      const blob = await renderInvoiceBlob({ invoice, termsAndConditions });
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = `invoice-${invoice.invoice_number || "draft"}.pdf`;
      link.click();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
    } catch {
      toast.error("Could not generate the invoice PDF. Please retry.");
    } finally {
      active.current = false;
      setLoading(false);
    }
  }
  return (
    <Button type="button" variant={variant} size={iconOnly ? "icon" : "default"} aria-label={loading ? "Preparing PDF" : "Download PDF"} disabled={loading} onClick={() => void download()}>
      <Download className="size-4" aria-hidden="true" />
      {!iconOnly && (loading ? "Preparing…" : "Download PDF")}
    </Button>
  );
}
