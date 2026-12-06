import { describe, expect, it } from "vitest";
import { computeTotals, validateInvoice, type InvoiceLineItem } from "./invoices";

const items: InvoiceLineItem[] = [
  { description: "Design", quantity: 2, unit_price: 100 },
  { description: "Development", quantity: 1, unit_price: 300 },
];

describe("computeTotals", () => {
  it("returns all zeros for an empty invoice", () => {
    expect(computeTotals([], "percent", 0, "percent", 0)).toEqual({
      subtotal: 0,
      discount_amount: 0,
      tax_amount: 0,
      grand_total: 0,
    });
  });

  it("applies a percent discount then percent tax on the discounted amount", () => {
    // subtotal = 500; 10% discount = 50; taxable = 450; 15% tax = 67.5; total = 517.5
    const totals = computeTotals(items, "percent", 10, "percent", 15);
    expect(totals).toEqual({ subtotal: 500, discount_amount: 50, tax_amount: 67.5, grand_total: 517.5 });
  });

  it("applies a fixed discount and fixed tax", () => {
    const totals = computeTotals(items, "fixed", 40, "fixed", 25);
    expect(totals).toEqual({ subtotal: 500, discount_amount: 40, tax_amount: 25, grand_total: 485 });
  });

  it("clamps a fixed discount so it never exceeds the subtotal (and can't go negative)", () => {
    const totals = computeTotals(items, "fixed", 10_000, "percent", 10);
    expect(totals.discount_amount).toBe(500);
    expect(totals.tax_amount).toBe(0); // taxable amount is 0 after a full discount
    expect(totals.grand_total).toBe(0);
  });

  it("ignores a line item with zero quantity for its own contribution", () => {
    const totals = computeTotals([{ description: "Free sample", quantity: 0, unit_price: 50 }], "percent", 0, "percent", 0);
    expect(totals.subtotal).toBe(0);
  });

  it("totals are unaffected by the optional unit label", () => {
    const withUnit: InvoiceLineItem[] = [{ description: "Design", quantity: 2, unit: "hrs", unit_price: 100 }];
    expect(computeTotals(withUnit, "percent", 0, "percent", 0).subtotal).toBe(200);
  });
});

describe("validateInvoice", () => {
  const valid = {
    invoice_number: "INV-001",
    client_name: "Acme Co",
    due_date: "2026-01-01",
    currency: "USD",
    line_items: items,
    discount_type: "percent" as const,
    discount_value: 0,
    tax_type: "percent" as const,
    tax_value: 0,
  };

  it("accepts a complete, valid invoice", () => {
    expect(validateInvoice(valid)).toBeNull();
  });

  it("requires an invoice number", () => {
    expect(validateInvoice({ ...valid, invoice_number: "" })).toMatch(/invoice number/i);
  });

  it("requires at least one line item", () => {
    expect(validateInvoice({ ...valid, line_items: [] })).toMatch(/line item/i);
  });

  it("rejects a line item with zero quantity", () => {
    expect(validateInvoice({ ...valid, line_items: [{ description: "x", quantity: 0, unit_price: 1 }] })).toMatch(/quantity/i);
  });

  it("rejects a negative unit price", () => {
    expect(validateInvoice({ ...valid, line_items: [{ description: "x", quantity: 1, unit_price: -1 }] })).toMatch(/price/i);
  });

  it("rejects a percent discount over 100", () => {
    expect(validateInvoice({ ...valid, discount_value: 150 })).toMatch(/100/);
  });

  it("rejects an unrecognized currency", () => {
    expect(validateInvoice({ ...valid, currency: "XXX" })).toMatch(/currency/i);
  });

  it("rejects an overly long unit label", () => {
    expect(
      validateInvoice({ ...valid, line_items: [{ description: "x", quantity: 1, unit_price: 1, unit: "x".repeat(21) }] }),
    ).toMatch(/unit/i);
  });
});
