import { PDFDownloadLink } from "@react-pdf/renderer";
import { DownloadSimple as Download } from "@phosphor-icons/react";
import { Button } from "@/components/ui/button";
import type { Invoice } from "@/lib/invoices";
import { InvoiceDocument } from "./InvoiceDocument";

export function InvoiceDownloadButton({
  invoice,
  variant = "default",
  iconOnly = false,
}: {
  invoice: Partial<Invoice> & { logoUrl?: string };
  variant?: "default" | "outline" | "ghost";
  iconOnly?: boolean;
}) {
  const fileName = `invoice-${invoice.invoice_number || "draft"}.pdf`;
  return (
    <PDFDownloadLink document={<InvoiceDocument invoice={invoice} />} fileName={fileName}>
      {({ loading }) =>
        iconOnly ? (
          <Button type="button" variant={variant} size="icon" aria-label="Download PDF" disabled={loading}>
            <Download className="size-4" />
          </Button>
        ) : (
          <Button type="button" variant={variant} disabled={loading}>
            <Download className="mr-2 size-4" />
            {loading ? "Preparing…" : "Download PDF"}
          </Button>
        )
      }
    </PDFDownloadLink>
  );
}
