// @vitest-environment node
import { renderToBuffer } from "@react-pdf/renderer";
import { describe, expect, it } from "vitest";
import { InvoiceDocument } from "./InvoiceDocument";
import { DEFAULT_INVOICE_TERMS, resolveInvoiceTerms } from "@/lib/invoice-terms";

describe("invoice document", () => {
  it("renders a branded two-page PDF when Business Profile terms are blank", async () => {
    expect(resolveInvoiceTerms(" ")).toBe(DEFAULT_INVOICE_TERMS);
    expect(resolveInvoiceTerms("Custom terms")).toBe("Custom terms");
    const pdf = await renderToBuffer(
      <InvoiceDocument invoice={{
        invoice_number: "INV-42",
        business_name: "Recko Media",
        client_name: "Test client",
        currency: "USD",
        line_items: [{ description: "Brand strategy\nCampaign planning", quantity: 1, unit: "project", unit_price: 200 }],
        subtotal: 200,
        grand_total: 200,
      }} />,
    );
    expect(pdf.subarray(0, 4).toString()).toBe("%PDF");
    const structure = pdf.toString("latin1");
    expect(structure.match(/\/Type\s+\/Page\b/g)).toHaveLength(2);
    expect(structure).toMatch(/\/Subtype\s+\/Image\b/);
  });
});
