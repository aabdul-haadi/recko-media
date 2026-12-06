import { useEffect } from "react";
import { useInfiniteQuery, useQuery, useQueryClient } from "@tanstack/react-query";
import { getSupabase, isSupabaseConfigured } from "@/lib/supabase";
import { signStoragePaths } from "@/lib/storage-signing";

export type InvoiceLineItem = { description: string; quantity: number; unit?: string; unit_price: number };
export type AmountType = "percent" | "fixed";
export type InvoiceStatus = "draft" | "sent" | "paid" | "overdue";

export type Invoice = {
  id: string;
  invoice_number: string;
  status: InvoiceStatus;
  currency: string;
  issue_date: string;
  due_date: string;
  payment_terms: string;
  business_name: string;
  business_address: string;
  business_email: string;
  business_phone: string;
  business_logo: string;
  client_name: string;
  client_address: string;
  client_email: string;
  client_phone: string;
  client_logo: string;
  line_items: InvoiceLineItem[];
  discount_type: AmountType;
  discount_value: number;
  tax_type: AmountType;
  tax_value: number;
  subtotal: number;
  discount_amount: number;
  tax_amount: number;
  grand_total: number;
  payment_instructions: string;
  notes: string;
  footer_text: string;
  created_at: string;
  updated_at: string;
};
export type InvoiceCard = Invoice & { logoUrl?: string; clientLogoUrl?: string };

export const invoicesKey = ["invoices"];
export const PAGE_SIZE = 24;

export const CURRENCIES: { code: string; label: string }[] = [
  { code: "USD", label: "US Dollar" },
  { code: "EUR", label: "Euro" },
  { code: "GBP", label: "British Pound" },
  { code: "PKR", label: "Pakistani Rupee" },
  { code: "AED", label: "UAE Dirham" },
  { code: "SAR", label: "Saudi Riyal" },
  { code: "CAD", label: "Canadian Dollar" },
  { code: "AUD", label: "Australian Dollar" },
  { code: "INR", label: "Indian Rupee" },
];

export function formatMoney(amount: number, currency: string): string {
  try {
    return new Intl.NumberFormat(undefined, { style: "currency", currency }).format(amount || 0);
  } catch {
    return `${currency} ${(amount || 0).toFixed(2)}`;
  }
}

export function lineTotal(item: InvoiceLineItem): number {
  return (Number(item.quantity) || 0) * (Number(item.unit_price) || 0);
}

/**
 * Single source of truth for invoice math — called on every keystroke for the on-screen
 * totals AND right before saving (never trust a client-held total blindly). Discount is
 * clamped so a typo (e.g. 100% off a $50 invoice twice) can never push a total negative.
 */
export function computeTotals(
  lineItems: InvoiceLineItem[],
  discountType: AmountType,
  discountValue: number,
  taxType: AmountType,
  taxValue: number,
) {
  const subtotal = lineItems.reduce((sum, item) => sum + lineTotal(item), 0);
  const rawDiscount = discountType === "percent" ? (subtotal * (Number(discountValue) || 0)) / 100 : Number(discountValue) || 0;
  const discount_amount = Math.min(Math.max(rawDiscount, 0), subtotal);
  const taxable = subtotal - discount_amount;
  const rawTax = taxType === "percent" ? (taxable * (Number(taxValue) || 0)) / 100 : Number(taxValue) || 0;
  const tax_amount = Math.max(rawTax, 0);
  const grand_total = taxable + tax_amount;
  return {
    subtotal: round2(subtotal),
    discount_amount: round2(discount_amount),
    tax_amount: round2(tax_amount),
    grand_total: round2(grand_total),
  };
}

function round2(value: number) {
  return Math.round((value + Number.EPSILON) * 100) / 100;
}

export function validateInvoice(value: Partial<Invoice>): string | null {
  if (!value.invoice_number?.trim()) return "Invoice number is required.";
  if (!value.client_name?.trim()) return "Client name is required.";
  if (!value.due_date) return "Due date is required.";
  const items = value.line_items ?? [];
  if (items.length === 0) return "Add at least one line item.";
  for (const item of items) {
    if (!item.description?.trim()) return "Every line item needs a description.";
    if (!(Number(item.quantity) > 0)) return "Line item quantity must be greater than zero.";
    if (!(Number(item.unit_price) >= 0)) return "Line item unit price can't be negative.";
    if ((item.unit ?? "").length > 20) return "Unit label is too long.";
  }
  if (!(Number(value.discount_value ?? 0) >= 0)) return "Discount can't be negative.";
  if (!(Number(value.tax_value ?? 0) >= 0)) return "Tax can't be negative.";
  if (value.discount_type === "percent" && Number(value.discount_value ?? 0) > 100) return "A percentage discount can't exceed 100%.";
  if (!CURRENCIES.some((c) => c.code === value.currency)) return "Choose a valid currency.";
  return null;
}

async function withUrls(items: Invoice[]): Promise<InvoiceCard[]> {
  const paths = items.flatMap((item) => [item.business_logo, item.client_logo]);
  const urls = await signStoragePaths(getSupabase(), "invoices", paths).catch(() => new Map<string, string>());
  return items.map((item) => ({
    ...item,
    logoUrl: urls.get(item.business_logo) || "",
    clientLogoUrl: urls.get(item.client_logo) || "",
  }));
}

export async function fetchInvoicesFirstPage(status = ""): Promise<InvoiceCard[]> {
  if (!isSupabaseConfigured()) return [];
  let query = getSupabase()
    .from("invoices")
    .select("*")
    .order("issue_date", { ascending: false })
    .order("created_at", { ascending: false })
    .range(0, PAGE_SIZE - 1);
  if (status) query = query.eq("status", status);
  const { data, error } = await query;
  if (error) return [];
  return withUrls((data ?? []) as Invoice[]);
}

export async function fetchInvoiceById(id: string): Promise<InvoiceCard | null> {
  if (!isSupabaseConfigured() || !id) return null;
  const { data, error } = await getSupabase().from("invoices").select("*").eq("id", id).maybeSingle();
  if (error || !data) return null;
  const [item] = await withUrls([data as Invoice]);
  return item ?? null;
}

export function useInvoices(search = "", status = "", initialFirstPage?: InvoiceCard[]) {
  const client = useQueryClient();
  useEffect(() => {
    if (!isSupabaseConfigured()) return;
    const supabase = getSupabase();
    let timer: ReturnType<typeof setTimeout>;
    const channel = supabase
      .channel("invoices-admin")
      .on("postgres_changes", { event: "*", schema: "public", table: "invoices" }, () => {
        clearTimeout(timer);
        timer = setTimeout(() => void client.invalidateQueries({ queryKey: invoicesKey }), 300);
      })
      .subscribe();
    return () => {
      clearTimeout(timer);
      void supabase.removeChannel(channel);
    };
  }, [client]);

  return useInfiniteQuery({
    queryKey: ["invoices", search, status],
    initialPageParam: 0,
    staleTime: 30_000,
    ...(initialFirstPage && !search && !status ? { initialData: { pages: [initialFirstPage], pageParams: [0] } } : {}),
    queryFn: async ({ pageParam }) => {
      if (!isSupabaseConfigured()) return [];
      let query = getSupabase()
        .from("invoices")
        .select("*")
        .order("issue_date", { ascending: false })
        .order("created_at", { ascending: false })
        .range(pageParam, pageParam + PAGE_SIZE - 1);
      if (status) query = query.eq("status", status);
      if (search) query = query.or(`invoice_number.ilike.%${search.replace(/[%_,]/g, "")}%,client_name.ilike.%${search.replace(/[%_,]/g, "")}%`);
      const { data, error } = await query;
      if (error) throw new Error("Could not load invoices. Check your connection and try again.");
      return withUrls((data ?? []) as Invoice[]);
    },
    getNextPageParam: (last, pages) => (last.length === PAGE_SIZE ? pages.length * PAGE_SIZE : undefined),
  });
}

export function useInvoice(id: string, initialData?: InvoiceCard | null) {
  return useQuery({
    queryKey: ["invoices", "detail", id],
    enabled: Boolean(id) && id !== "new" && isSupabaseConfigured(),
    ...(initialData !== undefined ? { initialData } : {}),
    queryFn: async () => {
      const { data, error } = await getSupabase().from("invoices").select("*").eq("id", id).maybeSingle();
      if (error) throw new Error("Could not load this invoice.");
      if (!data) return null;
      const [item] = await withUrls([data as Invoice]);
      return item ?? null;
    },
  });
}

export function emptyInvoice(): Partial<Invoice> {
  const today = new Date();
  const due = new Date(today);
  due.setDate(due.getDate() + 14);
  return {
    invoice_number: "",
    status: "draft",
    currency: "USD",
    issue_date: today.toISOString().slice(0, 10),
    due_date: due.toISOString().slice(0, 10),
    payment_terms: "Net 14",
    business_name: "",
    business_address: "",
    business_email: "",
    business_phone: "",
    business_logo: "",
    client_name: "",
    client_address: "",
    client_email: "",
    client_phone: "",
    client_logo: "",
    line_items: [{ description: "", quantity: 1, unit: "", unit_price: 0 }],
    discount_type: "percent",
    discount_value: 0,
    tax_type: "percent",
    tax_value: 0,
    subtotal: 0,
    discount_amount: 0,
    tax_amount: 0,
    grand_total: 0,
    payment_instructions: "",
    notes: "",
    footer_text: "",
  };
}

export async function uploadInvoiceLogo(file: File, folder?: string): Promise<string> {
  if (!["image/png", "image/jpeg", "image/webp", "image/svg+xml"].includes(file.type)) {
    throw new Error("Choose a PNG, JPEG, WebP or SVG image.");
  }
  if (!file.size || file.size > 5 * 1024 * 1024) {
    throw new Error("Logos must be smaller than 5 MB.");
  }
  // The PDF renderer embeds JPEG and PNG. Rasterize other accepted formats before storing them.
  let image: Blob = file;
  if (file.type !== "image/png" && file.type !== "image/jpeg") {
    const source = URL.createObjectURL(file);
    try {
      const element = new Image();
      element.src = source;
      await element.decode();
      const scale = Math.min(1, 1200 / Math.max(element.naturalWidth, element.naturalHeight));
      const canvas = document.createElement("canvas");
      canvas.width = Math.max(1, Math.round(element.naturalWidth * scale));
      canvas.height = Math.max(1, Math.round(element.naturalHeight * scale));
      const context = canvas.getContext("2d");
      if (!context) throw new Error("Could not prepare the logo.");
      context.drawImage(element, 0, 0, canvas.width, canvas.height);
      image = await new Promise<Blob>((resolve, reject) => {
        canvas.toBlob((blob) => blob ? resolve(blob) : reject(new Error("Could not prepare the logo.")), "image/png");
      });
    } finally {
      URL.revokeObjectURL(source);
    }
  }
  const extension = image.type === "image/jpeg" ? "jpg" : "png";
  const path = `${folder ?? crypto.randomUUID()}/${crypto.randomUUID()}.${extension}`;
  const { error } = await getSupabase()
    .storage.from("invoices")
    .upload(path, image, { cacheControl: "3600", upsert: false, contentType: image.type });
  if (error) throw error;
  return path;
}

export async function saveInvoice(value: Partial<Invoice>): Promise<Invoice> {
  const error = validateInvoice(value);
  if (error) throw new Error(error);
  const totals = computeTotals(
    value.line_items ?? [],
    value.discount_type ?? "percent",
    value.discount_value ?? 0,
    value.tax_type ?? "percent",
    value.tax_value ?? 0,
  );
  const supabase = getSupabase();
  const { logoUrl: _logo, clientLogoUrl: _clientLogo, created_at: _created, updated_at: _updated, id: _id, ...fields } = value as Partial<InvoiceCard>;
  const payload = { ...fields, ...totals };
  if (value.id) {
    const { data, error: saveError } = await supabase
      .from("invoices")
      .update(payload)
      .eq("id", value.id)
      .eq("updated_at", value.updated_at)
      .select("*")
      .single();
    if (saveError) {
      throw new Error(
        saveError.message.includes("duplicate") ? "This invoice number is already in use." : "This invoice changed or could not be saved.",
      );
    }
    return data as Invoice;
  }
  const { data, error: insertError } = await supabase.from("invoices").insert(payload).select("*").single();
  if (insertError) {
    throw new Error(insertError.message.includes("duplicate") ? "This invoice number is already in use." : "Could not create this invoice.");
  }
  return data as Invoice;
}

export async function duplicateInvoice(item: Invoice): Promise<Invoice> {
  const { id: _id, created_at: _createdAt, updated_at: _updatedAt, ...copy } = item;
  return saveInvoice({
    ...copy,
    invoice_number: `${item.invoice_number}-COPY-${Date.now().toString().slice(-5)}`,
    status: "draft",
  });
}

export async function deleteInvoice(item: Invoice): Promise<void> {
  const { error } = await getSupabase().from("invoices").delete().eq("id", item.id).eq("updated_at", item.updated_at).select("id").single();
  if (error) throw error;
}

export async function markOverdue(item: Invoice): Promise<void> {
  const { error } = await getSupabase()
    .from("invoices")
    .update({ status: "overdue" })
    .eq("id", item.id)
    .eq("updated_at", item.updated_at).select("id").single();
  if (error) throw error;
}

export function isPastDue(item: Pick<Invoice, "status" | "due_date">): boolean {
  if (item.status !== "sent") return false;
  return new Date(item.due_date) < new Date(new Date().toDateString());
}

/**
 * Emails the given invoice as a PDF via the server (/api/send-invoice-email). The server never
 * trusts anything but the message/recipient here — it re-fetches the authoritative invoice row
 * itself, scoped by the forwarded access token, before rendering or sending anything.
 */
export async function sendInvoiceEmail(payload: {
  invoiceId: string;
  recipientEmail: string;
  subject: string;
  message: string;
}): Promise<void> {
  const { data } = await getSupabase().auth.getSession();
  const token = data.session?.access_token;
  if (!token) throw new Error("You're signed out. Sign in again to send email.");
  const response = await fetch("/api/send-invoice-email", {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
    body: JSON.stringify(payload),
    signal: AbortSignal.timeout(60_000),
  });
  const body = (await response.json().catch(() => null)) as { ok?: boolean; error?: string } | null;
  if (!response.ok || !body?.ok) throw new Error(body?.error || "Could not send this invoice email.");
}
