import { expect, test } from "@playwright/test";
import { readFile } from "node:fs/promises";
import { loginAsAdmin, resetStub } from "./helpers";

test("new invoice inherits Business Profile and downloads the same two-page PDF @mobile", async ({ page }) => {
  test.setTimeout(180_000);
  await resetStub();
  const id = "2e9fa187-e409-4fd9-a190-b886c9ffc841";
  const timestamp = "2026-01-01T00:00:00Z";
  const profile = {
    id: "default", business_name: "Recko Media", business_address: "Studio headquarters",
    business_email: "invoices@example.com", business_phone: "+12025550100", business_logo: "",
    terms_and_conditions: "", invoice_prefix: "INV-", invoice_next_number: 40,
    created_at: timestamp, updated_at: timestamp,
  };
  let allocations = 0;
  let rejectUpdate = true;
  let invoice: Record<string, unknown> | undefined;
  await page.route("**/rest/v1/business_profile?*", (route) => route.fulfill({ json: [profile] }));
  await page.route("**/rest/v1/rpc/next_invoice_number", (route) => {
    allocations++;
    return route.fulfill({ json: "INV-40" });
  });
  await page.route("**/rest/v1/invoices?*", async (route) => {
    const method = route.request().method();
    if (method === "GET") return route.fulfill({ json: invoice ? [invoice] : [] });
    if (method === "PATCH" && rejectUpdate) {
      rejectUpdate = false;
      return route.abort("timedout");
    }
    const payload = route.request().postDataJSON();
    expect(payload).not.toHaveProperty("logoUrl");
    expect(payload).not.toHaveProperty("clientLogoUrl");
    invoice = { ...invoice, ...payload, id, created_at: timestamp, updated_at: timestamp };
    return route.fulfill({ json: invoice });
  });

  await loginAsAdmin(page);
  await page.goto("/admin/invoices/new");
  await expect(page).toHaveURL(/\/admin-pannel\/invoices\/new$/);
  await expect(page.getByRole("heading", { name: "New invoice" })).toBeVisible({ timeout: 60_000 });
  await expect(page.getByRole("textbox", { name: "Business name" })).toHaveValue("Recko Media");
  await expect(page.getByRole("textbox", { name: "Invoice number" })).toHaveValue("INV-40");
  await page.getByRole("textbox", { name: "Client name" }).fill("Test client");
  await page.getByRole("textbox", { name: "Description" }).fill("Brand strategy\nCampaign planning");
  await page.getByRole("spinbutton", { name: "Unit price" }).fill("200");
  await page.getByRole("button", { name: "Create invoice" }).click();
  await expect(page).toHaveURL(new RegExp(id + "$"));
  await expect(page.getByRole("heading", { name: "Edit invoice" })).toBeVisible({ timeout: 45_000 });
  expect(allocations).toBe(1);

  await page.getByRole("textbox", { name: "Client name" }).fill("Updated client");
  const save = page.getByRole("button", { name: "Save changes" });
  await save.click();
  await expect(page.getByText("This invoice changed or could not be saved.")).toBeVisible();
  await expect(save).toBeEnabled();
  await save.click();
  await expect(page.getByText("Invoice saved.")).toBeVisible();
  expect(invoice?.["client_name"]).toBe("Updated client");
  expect(invoice?.["grand_total"]).toBe(200);

  const downloadLink = page.getByRole("link", { name: "Download PDF" });
  const preview = page.getByTitle("Invoice and Terms & Conditions PDF preview");
  await expect(preview).toBeVisible({ timeout: 45_000 });
  expect(await preview.getAttribute("src")).toBe(await downloadLink.getAttribute("href"));
  const download = page.waitForEvent("download");
  await downloadLink.click();
  const pdf = await readFile((await (await download).path())!);
  expect(pdf.subarray(0, 4).toString()).toBe("%PDF");
  expect(pdf.toString("latin1").match(/\/Type\s+\/Page\b/g)).toHaveLength(2);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(await page.evaluate(() => innerWidth + 1));
});

test("invoice management, logo upload, and unconfigured SMTP stay usable @mobile", async ({ page }) => {
  test.setTimeout(180_000);
  await resetStub();
  const id = "2e9fa187-e409-4fd9-a190-b886c9ffc842";
  const stamp = "2026-01-01T00:00:00Z";
  const row = {
    id, invoice_number: "INV-41", status: "sent", client_name: "Test client",
    client_email: "test@example.com", due_date: "2025-01-01", currency: "USD",
    grand_total: 42, business_logo: "", client_logo: "", updated_at: stamp,
  };
  let invoice: typeof row | undefined = row;
  let profile = {
    id: "default", business_name: "Recko Media", business_logo: "", invoice_prefix: "INV-",
    invoice_next_number: 42, terms_and_conditions: "", updated_at: stamp,
  };
  await page.route((url) => url.pathname.endsWith("/rest/v1/invoices"), (route) => {
    const method = route.request().method();
    if (method === "PATCH" && invoice) {
      invoice = { ...invoice, ...route.request().postDataJSON() };
      return route.fulfill({ json: { id } });
    }
    if (method === "DELETE") {
      invoice = undefined;
      return route.fulfill({ json: { id } });
    }
    const status = new URL(route.request().url()).searchParams.get("status");
    return route.fulfill({ json: invoice && (!status || status === "eq." + invoice.status) ? [invoice] : [] });
  });
  await page.route((url) => url.pathname.endsWith("/rest/v1/business_profile"), (route) => {
    if (route.request().method() === "PATCH") {
      profile = { ...profile, ...route.request().postDataJSON() };
      return route.fulfill({ json: profile });
    }
    return route.fulfill({ json: [profile] });
  });
  await page.route((url) => url.pathname.includes("/storage/v1/object/invoices/"), (route) =>
    route.fulfill({ json: { Key: new URL(route.request().url()).pathname } }),
  );
  await page.route((url) => url.pathname.includes("/storage/v1/object/sign/invoices/"), (route) =>
    route.fulfill({ json: { signedURL: "/object/sign/invoices/test.png?token=test" } }),
  );
  await page.route("**/api/send-invoice-email", (route) =>
    route.fulfill({ status: 503, json: { ok: false, error: "Email sending isn't configured yet." } }),
  );
  await loginAsAdmin(page);
  await page.goto("/admin-pannel/settings/business-profile");
  const editName = page.getByRole("textbox", { name: "Business name" });
  await expect(editName).toHaveValue("Recko Media", { timeout: 60_000 });
  await editName.fill("Recko Media Studio");
  await page.getByLabel("Upload Logo").setInputFiles("public/favicon-32x32.png");
  await expect(page.getByText("Logo uploaded.")).toBeVisible();
  await page.getByRole("button", { name: "Save changes" }).click();
  await expect(page.getByText("Business profile saved.")).toBeVisible();
  expect(profile.business_logo).toMatch(/^business-profile\//);
  expect(profile.business_name).toBe("Recko Media Studio");

  await page.goto("/admin-pannel/invoices");
  await expect(page.getByRole("link", { name: "INV-41" })).toBeVisible({ timeout: 45_000 });
  await page.getByRole("button", { name: "Mark overdue" }).click();
  await expect(page.getByText("Marked as overdue.")).toBeVisible();
  expect(invoice?.status).toBe("overdue");
  await page.getByRole("button", { name: "Overdue", exact: true }).click();
  await expect(page.getByRole("link", { name: "INV-41" })).toBeVisible();
  await page.getByRole("button", { name: "Send via email" }).click();
  const email = page.getByRole("dialog", { name: "Email this invoice" });
  await expect(email).toBeVisible();
  await email.getByRole("button", { name: "Send", exact: true }).click();
  await expect(page.getByText("Email sending isn't configured yet.")).toBeVisible();
  await expect(email.getByRole("button", { name: "Send", exact: true })).toBeEnabled();
  await email.getByRole("button", { name: "Cancel", exact: true }).click();
  await page.getByRole("button", { name: "Delete", exact: true }).click();
  await page.getByRole("alertdialog").getByRole("button", { name: "Delete", exact: true }).click();
  await expect(page.getByText("No invoices found.")).toBeVisible();
  expect(invoice).toBeUndefined();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(await page.evaluate(() => innerWidth + 1));
});
