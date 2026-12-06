import { useEffect, useMemo, useRef, useState } from "react";
import { Link, useNavigate } from "@tanstack/react-router";
import { ArrowLeft, Plus, Trash } from "@phosphor-icons/react";
import { useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { getSupabase } from "@/lib/supabase";
import {
  CURRENCIES,
  computeTotals,
  emptyInvoice,
  formatMoney,
  saveInvoice,
  uploadInvoiceLogo,
  useInvoice,
  type Invoice,
  type InvoiceLineItem,
} from "@/lib/invoices";
import { allocateNextInvoiceNumber, useBusinessProfile } from "@/lib/business-profile";
import { useConfirm } from "../confirm";
import { Field, ImageField } from "../shared";
import { InvoicePreview } from "./InvoicePreview";

import { SendInvoiceEmailDialog } from "./SendInvoiceEmailDialog";

/** Debounces a value so the embedded PDF preview only redraws after typing pauses. */
function useDebouncedValue<T>(value: T, delayMs: number): T {
  const [debounced, setDebounced] = useState(value);
  useEffect(() => {
    const timer = setTimeout(() => setDebounced(value), delayMs);
    return () => clearTimeout(timer);
  }, [value, delayMs]);
  return debounced;
}

export function InvoiceEditorPage({ id }: { id: string }) {
  const isNew = id === "new";
  const confirm = useConfirm();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const existing = useInvoice(id);

  const [form, setForm] = useState<Partial<Invoice>>(emptyInvoice());
  const [logoUrl, setLogoUrl] = useState("");
  const [clientLogoUrl, setClientLogoUrl] = useState("");
  const [dirty, setDirty] = useState(false);
  const [busy, setBusy] = useState(false);
  const [loaded, setLoaded] = useState(isNew);
  const [prefilled, setPrefilled] = useState(!isNew);
  const [prefillError, setPrefillError] = useState("");
  const allocation = useRef<Promise<string> | undefined>(undefined);
  const active = useRef(false);
  const businessProfile = useBusinessProfile();

  useEffect(() => {
    if (!isNew && existing.data && !loaded) {
      setForm(existing.data);
      setLogoUrl(existing.data.logoUrl ?? "");
      setClientLogoUrl(existing.data.clientLogoUrl ?? "");
      setLoaded(true);
    }
  }, [existing.data, isNew, loaded]);

  const profile = businessProfile.data;
  useEffect(() => {
    if (!isNew || prefilled || prefillError || !profile) return;
    let current = true;
    allocation.current ??= allocateNextInvoiceNumber();
    void allocation.current.then((number) => {
      if (!current) return;
      setForm((old) => ({
        ...old,
        invoice_number: number,
        business_name: profile.business_name,
        business_address: profile.business_address,
        business_email: profile.business_email,
        business_phone: profile.business_phone,
        business_logo: profile.business_logo,
      }));
      setLogoUrl(profile.logoUrl ?? "");
      setPrefilled(true);
    }).catch(() => {
      if (current) setPrefillError("Could not reserve an invoice number.");
    });
    return () => { current = false; };
  }, [isNew, prefilled, prefillError, profile]);

  useEffect(() => {
    if (!dirty) return;
    const handler = (event: BeforeUnloadEvent) => {
      event.preventDefault();
      event.returnValue = "";
    };
    window.addEventListener("beforeunload", handler);
    return () => window.removeEventListener("beforeunload", handler);
  }, [dirty]);

  function update<K extends keyof Invoice>(key: K, value: Invoice[K]) {
    setForm((old) => ({ ...old, [key]: value }));
    setDirty(true);
  }

  const lineItems = form.line_items ?? [];
  function updateLineItem(index: number, patch: Partial<InvoiceLineItem>) {
    const next = lineItems.map((item, i) => (i === index ? { ...item, ...patch } : item));
    update("line_items", next);
  }
  function addLineItem() {
    update("line_items", [...lineItems, { description: "", quantity: 1, unit: "", unit_price: 0 }]);
  }
  function removeLineItem(index: number) {
    update("line_items", lineItems.filter((_, i) => i !== index));
  }

  const totals = computeTotals(
    lineItems,
    form.discount_type ?? "percent",
    form.discount_value ?? 0,
    form.tax_type ?? "percent",
    form.tax_value ?? 0,
  );

  const previewInvoice = useMemo(() => ({
    ...form,
    ...computeTotals(form.line_items ?? [], form.discount_type ?? "percent", form.discount_value ?? 0, form.tax_type ?? "percent", form.tax_value ?? 0),
    logoUrl,
    clientLogoUrl,
  }), [form, logoUrl, clientLogoUrl]);
  const debouncedPreview = useDebouncedValue(previewInvoice, 350);
  const termsAndConditions = useMemo(() => profile?.terms_and_conditions
    ? {
        text: profile.terms_and_conditions,
        logoUrl: profile.logoUrl,
        businessName: profile.business_name,
      }
    : undefined, [profile]);

  async function uploadLogoFor(field: "business_logo" | "client_logo", file: File) {
    if (active.current) return;
    active.current = true;
    setBusy(true);
    try {
      const path = await uploadInvoiceLogo(file);
      const { data, error } = await getSupabase().storage.from("invoices").createSignedUrl(path, 3600);
      if (error || !data?.signedUrl) throw new Error("Could not load the uploaded logo.");
      update(field, path);
      if (field === "business_logo") setLogoUrl(data?.signedUrl ?? "");
      else setClientLogoUrl(data?.signedUrl ?? "");
      toast.success("Logo uploaded.");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not upload logo.");
    } finally {
      active.current = false;
      setBusy(false);
    }
  }

  async function handleSave() {
    if (active.current) return;
    active.current = true;
    setBusy(true);
    try {
      const saved = await saveInvoice(form);
      queryClient.setQueryData(["invoices", "detail", saved.id], { ...saved, logoUrl, clientLogoUrl });
      void queryClient.invalidateQueries({ queryKey: ["invoices"] });
      toast.success(isNew ? "Invoice created." : "Invoice saved.");
      setDirty(false);
      if (isNew) {
        await navigate({ to: "/admin-pannel/invoices/$id", params: { id: saved.id } });
      } else {
        setForm(saved);
      }
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not save this invoice.");
    } finally {
      active.current = false;
      setBusy(false);
    }
  }

  async function handleBack() {
    if (dirty && !(await confirm({ title: "Discard unsaved changes?", description: "Unsaved invoice edits will be lost.", confirmLabel: "Discard" }))) return;
    await navigate({ to: "/admin-pannel/invoices" });
  }

  if (isNew && !prefilled) {
    const error = prefillError || (businessProfile.isError ? "Could not load Business Profile." : businessProfile.isSuccess && !profile ? "Business Profile is unavailable." : "");
    return (
      <div className="admin-card space-y-3 p-6">
        <p role={error ? "alert" : "status"}>{error || "Preparing invoice from Business Profile…"}</p>
        {error && <Button onClick={() => {
          allocation.current = undefined;
          setPrefillError("");
          void businessProfile.refetch();
        }}>Try again</Button>}
      </div>
    );
  }
  if (!isNew && existing.isLoading) return <p className="admin-card p-6">Loading invoice…</p>;
  if (!isNew && !existing.isLoading && !existing.data) {
    return (
      <div className="admin-card p-6">
        <p>Invoice not found.</p>
        <Link to="/admin-pannel/invoices" className="text-primary underline">Back to invoices</Link>
      </div>
    );
  }

  return (
    <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
      <fieldset disabled={busy} className="min-w-0 space-y-6">
        <h1 className="text-xl font-bold">{isNew ? "New invoice" : "Edit invoice"}</h1>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <button type="button" onClick={() => void handleBack()} className="inline-flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground">
            <ArrowLeft className="size-4" /> Back to invoices
          </button>
          <div className="flex flex-wrap gap-2">
            <SendInvoiceEmailDialog
              invoice={{ id: form.id ?? "", invoice_number: form.invoice_number ?? "", client_name: form.client_name ?? "", client_email: form.client_email ?? "", business_name: form.business_name ?? "" }}
              disabled={!form.id}
            />
            <Button onClick={() => void handleSave()} disabled={busy}>{busy ? "Processing…" : isNew ? "Create invoice" : "Save changes"}</Button>
          </div>
        </div>

        <section className="admin-card space-y-4 p-4 sm:p-5">
          <h2 className="font-semibold">Invoice details</h2>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Invoice number"><Input value={form.invoice_number ?? ""} onChange={(e) => update("invoice_number", e.target.value)} /></Field>
            <Field label="Status">
              <Select value={form.status ?? "draft"} onValueChange={(v) => update("status", v as Invoice["status"])}>
                <SelectTrigger aria-label="Status"><SelectValue /></SelectTrigger>
                <SelectContent>
                  {(["draft", "sent", "paid", "overdue"] as const).map((s) => (
                    <SelectItem key={s} value={s} className="capitalize">{s}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </Field>
            <Field label="Currency">
              <Select value={form.currency ?? "USD"} onValueChange={(v) => update("currency", v)}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  {CURRENCIES.map((c) => <SelectItem key={c.code} value={c.code}>{c.code} — {c.label}</SelectItem>)}
                </SelectContent>
              </Select>
            </Field>
            <Field label="Payment terms"><Input value={form.payment_terms ?? ""} onChange={(e) => update("payment_terms", e.target.value)} /></Field>
            <Field label="Issue date"><Input type="date" value={form.issue_date ?? ""} onChange={(e) => update("issue_date", e.target.value)} /></Field>
            <Field label="Due date"><Input type="date" value={form.due_date ?? ""} onChange={(e) => update("due_date", e.target.value)} /></Field>
          </div>
        </section>

        <section className="admin-card space-y-4 p-4 sm:p-5">
          <h2 className="font-semibold">Your business</h2>
          <p className="text-xs text-muted-foreground">
            Defaults come from <Link to="/admin-pannel/settings/business-profile" className="underline">Business profile</Link> — edit freely here for this invoice only.
          </p>
          <ImageField label="Logo" path={form.business_logo} onUpload={(file) => void uploadLogoFor("business_logo", file)} />
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Business name"><Input value={form.business_name ?? ""} onChange={(e) => update("business_name", e.target.value)} /></Field>
            <Field label="Email"><Input value={form.business_email ?? ""} onChange={(e) => update("business_email", e.target.value)} /></Field>
            <Field label="Phone"><Input value={form.business_phone ?? ""} onChange={(e) => update("business_phone", e.target.value)} /></Field>
            <Field label="Address" className="sm:col-span-2"><Textarea rows={2} value={form.business_address ?? ""} onChange={(e) => update("business_address", e.target.value)} /></Field>
          </div>
        </section>

        <section className="admin-card space-y-4 p-4 sm:p-5">
          <h2 className="font-semibold">Prepared for</h2>
          <ImageField label="Client logo" path={form.client_logo} onUpload={(file) => void uploadLogoFor("client_logo", file)} />
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Client name"><Input value={form.client_name ?? ""} onChange={(e) => update("client_name", e.target.value)} /></Field>
            <Field label="Email"><Input value={form.client_email ?? ""} onChange={(e) => update("client_email", e.target.value)} /></Field>
            <Field label="Phone"><Input value={form.client_phone ?? ""} onChange={(e) => update("client_phone", e.target.value)} /></Field>
            <Field label="Address" className="sm:col-span-2"><Textarea rows={2} value={form.client_address ?? ""} onChange={(e) => update("client_address", e.target.value)} /></Field>
          </div>
        </section>

        <section className="admin-card space-y-4 p-4 sm:p-5">
          <div className="flex items-center justify-between">
            <h2 className="font-semibold">Line items</h2>
            <Button type="button" size="sm" variant="outline" onClick={addLineItem}><Plus className="mr-1 size-4" />Add line</Button>
          </div>
          <div className="space-y-3">
            {lineItems.map((item, index) => (
              <div key={index} className="grid grid-cols-2 items-end gap-2 rounded-md border p-3 sm:grid-cols-[repeat(3,minmax(0,1fr))_auto]">
                <Field label="Description" className="col-span-full">
                  <Textarea rows={2} value={item.description} onChange={(e) => updateLineItem(index, { description: e.target.value })} placeholder={"Point-wise details\nwork fine here"} />
                </Field>
                <Field label="Qty"><Input type="number" min={0} value={item.quantity} onChange={(e) => updateLineItem(index, { quantity: Number(e.target.value) })} /></Field>
                <Field label="Unit"><Input value={item.unit ?? ""} onChange={(e) => updateLineItem(index, { unit: e.target.value })} placeholder="hrs" /></Field>
                <Field label="Unit price"><Input type="number" min={0} step="0.01" value={item.unit_price} onChange={(e) => updateLineItem(index, { unit_price: Number(e.target.value) })} /></Field>
                <Button type="button" size="icon" variant="ghost" aria-label="Remove line" disabled={lineItems.length <= 1} onClick={() => removeLineItem(index)}>
                  <Trash className="size-4" />
                </Button>
              </div>
            ))}
          </div>

          <div className="grid gap-4 border-t pt-4 sm:grid-cols-2">
            <div className="flex gap-2">
              <Field label="Discount" className="flex-1"><Input type="number" min={0} value={form.discount_value ?? 0} onChange={(e) => update("discount_value", Number(e.target.value))} /></Field>
              <Field label="Type">
                <Select value={form.discount_type ?? "percent"} onValueChange={(v) => update("discount_type", v as Invoice["discount_type"])}>
                  <SelectTrigger aria-label="Discount type" className="w-24"><SelectValue /></SelectTrigger>
                  <SelectContent><SelectItem value="percent">%</SelectItem><SelectItem value="fixed">Flat</SelectItem></SelectContent>
                </Select>
              </Field>
            </div>
            <div className="flex gap-2">
              <Field label="Tax" className="flex-1"><Input type="number" min={0} value={form.tax_value ?? 0} onChange={(e) => update("tax_value", Number(e.target.value))} /></Field>
              <Field label="Type">
                <Select value={form.tax_type ?? "percent"} onValueChange={(v) => update("tax_type", v as Invoice["tax_type"])}>
                  <SelectTrigger className="w-24"><SelectValue /></SelectTrigger>
                  <SelectContent><SelectItem value="percent">%</SelectItem><SelectItem value="fixed">Flat</SelectItem></SelectContent>
                </Select>
              </Field>
            </div>
          </div>

          <div className="ml-auto max-w-xs space-y-1 border-t pt-4 text-sm">
            <div className="flex justify-between"><span className="text-muted-foreground">Subtotal</span><span>{formatMoney(totals.subtotal, form.currency ?? "USD")}</span></div>
            <div className="flex justify-between"><span className="text-muted-foreground">Discount</span><span>-{formatMoney(totals.discount_amount, form.currency ?? "USD")}</span></div>
            <div className="flex justify-between"><span className="text-muted-foreground">Tax</span><span>+{formatMoney(totals.tax_amount, form.currency ?? "USD")}</span></div>
            <div className="flex justify-between border-t pt-2 text-base font-semibold"><span>Total due</span><span>{formatMoney(totals.grand_total, form.currency ?? "USD")}</span></div>
          </div>
        </section>

        <section className="admin-card space-y-4 p-4 sm:p-5">
          <h2 className="font-semibold">Payment & notes</h2>
          <Field label="Payment instructions / bank details"><Textarea rows={3} value={form.payment_instructions ?? ""} onChange={(e) => update("payment_instructions", e.target.value)} /></Field>
          <Field label="Notes"><Textarea rows={2} value={form.notes ?? ""} onChange={(e) => update("notes", e.target.value)} /></Field>
          <Field label="Footer text"><Input value={form.footer_text ?? ""} onChange={(e) => update("footer_text", e.target.value)} /></Field>
        </section>
      </fieldset>

      <div className="min-w-0 xl:sticky xl:top-20 xl:self-start">
        {businessProfile.isError ? <div className="admin-card space-y-3 p-4"><p role="alert">Could not load invoice terms.</p><Button onClick={() => void businessProfile.refetch()}>Retry</Button></div> : businessProfile.isPending ? <p role="status">Loading invoice terms…</p> : <InvoicePreview invoice={debouncedPreview} termsAndConditions={termsAndConditions} />}
      </div>
    </div>
  );
}
