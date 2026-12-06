import type { Readable } from "node:stream";
import { createClient } from "@supabase/supabase-js";
import { pdf } from "@react-pdf/renderer";
import { InvoiceDocument, type InvoiceTerms } from "@/components/admin/invoices/InvoiceDocument";
import { signStoragePaths } from "@/lib/storage-signing";
import type { Invoice } from "@/lib/invoices";

// Server-only: never imported by any client component. Reads the SMTP env vars directly from
// process.env (never VITE_-prefixed — anything VITE_* gets inlined into the client bundle by
// this project's Vite config, which would leak SMTP credentials into every visitor's browser).

type Body = { invoiceId?: unknown; recipientEmail?: unknown; subject?: unknown; message?: unknown };

function jsonError(status: number, error: string): Response {
  return new Response(JSON.stringify({ ok: false, error }), { status, headers: { "content-type": "application/json" } });
}

export async function handleSendInvoiceEmail(request: Request): Promise<Response> {
  let body: Body;
  try {
    const payload: unknown = await request.json();
    if (!payload || typeof payload !== "object" || Array.isArray(payload)) return jsonError(400, "Malformed request body.");
    body = payload as Body;
  } catch {
    return jsonError(400, "Malformed request body.");
  }

  const invoiceId = typeof body.invoiceId === "string" ? body.invoiceId : "";
  const message = typeof body.message === "string" ? body.message : "";
  if (!/^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i.test(invoiceId)) return jsonError(400, "Missing invoiceId.");
  if (!message.trim() || message.length > 4000) return jsonError(400, "Message is required and must be under 4000 characters.");
  const recipientOverride = typeof body.recipientEmail === "string" ? body.recipientEmail.trim() : "";
  const subjectOverride = typeof body.subject === "string" ? body.subject.trim() : "";

  if (subjectOverride.length > 200 || /[\r\n]/.test(subjectOverride)) return jsonError(422, "Enter a valid subject.");

  const authHeader = request.headers.get("authorization") ?? "";
  const token = authHeader.toLowerCase().startsWith("bearer ") ? authHeader.slice(7).trim() : "";
  if (!token) return jsonError(401, "Missing or invalid Authorization header.");

  const supabaseUrl = import.meta.env["VITE_SUPABASE_URL"] as string | undefined;
  const supabaseKey = import.meta.env["VITE_SUPABASE_PUBLISHABLE_KEY"] as string | undefined;
  if (!supabaseUrl || !supabaseKey) return jsonError(500, "Server is not configured.");

  // Request-scoped client authenticated as the caller's own JWT — never the browser singleton,
  // which would be unsafe to reuse across requests with different identities.
  const caller = createClient(supabaseUrl, supabaseKey, {
    auth: { persistSession: false, autoRefreshToken: false },
    global: { headers: { Authorization: `Bearer ${token}` } },
  });

  const { data: isAdmin, error: adminError } = await caller.rpc("is_admin");
  if (adminError) return jsonError(401, "Your session has expired. Sign in again.");
  if (isAdmin !== true) return jsonError(403, "You don't have permission to do this.");

  // Re-fetches the authoritative invoice row through the same client — this independently
  // re-enforces the real invoices_admin RLS policy, never trusting anything the client sent
  // about the invoice's own content.
  const { data: invoiceRow, error: invoiceError } = await caller.from("invoices").select("*").eq("id", invoiceId).maybeSingle();
  if (invoiceError || !invoiceRow) return jsonError(403, "You don't have permission to do this.");
  const invoice = invoiceRow as Invoice;

  const smtpHost = process.env["SMTP_HOST"];
  const smtpUser = process.env["SMTP_USER"];
  const smtpPass = process.env["SMTP_PASS"];
  const smtpFrom = process.env["SMTP_FROM"];
  if (!smtpHost || !smtpUser || !smtpPass || !smtpFrom) {
    return jsonError(503, "Email sending isn't configured yet. Set SMTP_HOST, SMTP_USER, SMTP_PASS and SMTP_FROM on the server.");
  }

  const recipientEmail = recipientOverride || invoice.client_email;
  if (!recipientEmail || !/^[^\s@<>,;]+@[^\s@<>,;]+\.[^\s@<>,;]+$/.test(recipientEmail)) return jsonError(422, "No valid recipient email for this invoice.");

  const { data: profileRow, error: profileError } = await caller.from("business_profile").select("*").eq("id", "default").maybeSingle();
  if (profileError) return jsonError(502, "Could not load Business Profile.");
  const logoPaths = [invoice.business_logo, invoice.client_logo, profileRow?.business_logo as string | undefined].filter(
    (p): p is string => Boolean(p),
  );
  const urls = await signStoragePaths(caller, "invoices", logoPaths).catch(() => new Map<string, string>());

  const termsAndConditions: InvoiceTerms | undefined = profileRow?.terms_and_conditions
    ? {
        text: profileRow.terms_and_conditions as string,
        logoUrl: urls.get(profileRow.business_logo as string) || undefined,
        businessName: (profileRow.business_name as string) || undefined,
      }
    : undefined;

  // Despite the name, @react-pdf/renderer's `toBuffer()` resolves to a readable stream, not a
  // Buffer (a known upstream naming wart, typed as the generic NodeJS.ReadableStream interface) —
  // at runtime it's a real Node Readable, which is what nodemailer's attachment `content` expects,
  // so there's no need to buffer it manually first.
  let pdfStream: Readable;
  try {
    pdfStream = (await pdf(
      <InvoiceDocument
        invoice={{ ...invoice, logoUrl: urls.get(invoice.business_logo) || "", clientLogoUrl: urls.get(invoice.client_logo) || "" }}
        termsAndConditions={termsAndConditions}
      />,
    ).toBuffer()) as unknown as Readable;
  } catch (error) {
    console.error("Failed to render invoice PDF for email", error);
    return jsonError(500, "Could not generate the invoice PDF.");
  }

  const { default: nodemailer } = await import("nodemailer");
  const transporter = nodemailer.createTransport({
    host: smtpHost,
    port: Number(process.env["SMTP_PORT"] ?? 587),
    connectionTimeout: 10_000,
    greetingTimeout: 10_000,
    socketTimeout: 20_000,
    secure: process.env["SMTP_SECURE"] === "true",
    auth: { user: smtpUser, pass: smtpPass },
  });

  try {
    await transporter.sendMail({
      from: smtpFrom,
      to: recipientEmail,
      subject: subjectOverride || `Invoice ${invoice.invoice_number} from ${invoice.business_name || "us"}`,
      text: message,
      attachments: [{ filename: `invoice-${invoice.invoice_number}.pdf`, content: pdfStream, contentType: "application/pdf" }],
    });
  } catch (error) {
    console.error("Failed to send invoice email", error);
    return jsonError(502, "Could not send the email. Check your SMTP settings and try again.");
  }

  return new Response(JSON.stringify({ ok: true }), { status: 200, headers: { "content-type": "application/json" } });
}
