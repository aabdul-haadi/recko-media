import { useEffect, useState } from "react";
import type { Invoice } from "@/lib/invoices";
import type { InvoiceTerms } from "./InvoiceDocument";
import { renderInvoiceBlob } from "./render-invoice-blob";

export function InvoicePreview({
  invoice,
  termsAndConditions,
}: {
  invoice: Partial<Invoice> & { logoUrl?: string | undefined; clientLogoUrl?: string | undefined };
  termsAndConditions?: InvoiceTerms | undefined;
}) {
  const [url, setUrl] = useState("");
  const [error, setError] = useState("");
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let current = true;
    let objectUrl = "";
    setUrl("");
    setError("");
    void Promise.resolve()
      .then(() => renderInvoiceBlob({ invoice, termsAndConditions }))
      .then((blob) => {
        if (!current) return;
        objectUrl = URL.createObjectURL(blob);
        setUrl(objectUrl);
      })
      .catch(() => {
        if (current) setError("Could not generate the PDF preview.");
      });
    return () => {
      current = false;
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [invoice, termsAndConditions, attempt]);

  return (
    <section className="admin-card min-w-0 space-y-3 p-4" aria-label="Invoice PDF">
      <div className="flex flex-wrap items-center gap-3">
        <h2 className="mr-auto font-semibold">PDF preview</h2>
        {url && (
          <>
            <a className="inline-flex min-h-11 items-center underline" href={url} target="_blank" rel="noopener">Open PDF</a>
            <a className="inline-flex min-h-11 items-center underline" href={url} download={`invoice-${invoice.invoice_number || "draft"}.pdf`}>Download PDF</a>
          </>
        )}
      </div>
      {error ? (
        <div><p role="alert">{error}</p><button type="button" className="min-h-11 underline" onClick={() => setAttempt((value) => value + 1)}>Retry preview</button></div>
      ) : url ? (
        <iframe className="h-[65dvh] w-full rounded border" src={url} title="Invoice and Terms & Conditions PDF preview" />
      ) : <p role="status">Preparing PDF preview…</p>}
    </section>
  );
}
