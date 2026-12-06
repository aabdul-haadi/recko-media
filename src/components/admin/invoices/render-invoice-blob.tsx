import type { ComponentProps } from "react";
import type { InvoiceDocument } from "./InvoiceDocument";

export async function renderInvoiceBlob(props: ComponentProps<typeof InvoiceDocument>): Promise<Blob> {
  const [{ pdf }, { InvoiceDocument: Document }] = await Promise.all([
    import("@react-pdf/renderer"),
    import("./InvoiceDocument"),
  ]);
  return pdf(<Document {...props} />).toBlob();
}
