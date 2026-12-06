import { describe, expect, it } from "vitest";
import { validateBusinessProfile } from "./business-profile";

describe("validateBusinessProfile", () => {
  const valid = {
    business_name: "ReckoMEDIA",
    invoice_prefix: "INV-",
    invoice_next_number: 1001,
    terms_and_conditions: "Payment due within 14 days.",
  };

  it("accepts a complete, valid profile", () => {
    expect(validateBusinessProfile(valid)).toBeNull();
  });

  it("rejects an overly long invoice prefix", () => {
    expect(validateBusinessProfile({ ...valid, invoice_prefix: "x".repeat(21) })).toMatch(/prefix/i);
  });

  it("rejects a next invoice number below 1", () => {
    expect(validateBusinessProfile({ ...valid, invoice_next_number: 0 })).toMatch(/next invoice number/i);
  });

  it("rejects overly long terms & conditions text", () => {
    expect(validateBusinessProfile({ ...valid, terms_and_conditions: "x".repeat(10_001) })).toMatch(/terms/i);
  });
});
