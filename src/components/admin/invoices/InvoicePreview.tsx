import { PDFViewer } from "@react-pdf/renderer";
import type { Invoice } from "@/lib/invoices";
import { InvoiceDocument } from "./InvoiceDocument";

/**
 * <PDFViewer> embeds the browser's own PDF renderer and regenerates the whole document on
 * every prop change — feed it a debounced copy of the form state (see InvoiceEditorPage),
 * never the raw per-keystroke state, or typing in any field will feel laggy.
 */
export function InvoicePreview({ invoice }: { invoice: Partial<Invoice> & { logoUrl?: string } }) {
  if (typeof window === "undefined") return null;
  return (
    <PDFViewer style={{ width: "100%", height: "100%", border: "none" }} showToolbar={false}>
      <InvoiceDocument invoice={invoice} />
    </PDFViewer>
  );
}
