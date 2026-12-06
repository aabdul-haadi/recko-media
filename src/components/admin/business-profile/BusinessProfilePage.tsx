import { useEffect, useRef, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { getSupabase } from "@/lib/supabase";
import {
  businessProfileKey,
  emptyBusinessProfile,
  saveBusinessProfile,
  uploadBusinessLogo,
  useBusinessProfile,
  type BusinessProfile,
} from "@/lib/business-profile";
import { Field, ImageField, PageHeader } from "../shared";

export function BusinessProfilePage() {
  const existing = useBusinessProfile();
  const queryClient = useQueryClient();
  const active = useRef(false);
  const [form, setForm] = useState<Partial<BusinessProfile>>(emptyBusinessProfile());
  const [logoUrl, setLogoUrl] = useState("");
  const [loaded, setLoaded] = useState(false);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (existing.data && !loaded) {
      setForm(existing.data);
      setLogoUrl(existing.data.logoUrl ?? "");
      setLoaded(true);
    }
  }, [existing.data, loaded]);

  function update<K extends keyof BusinessProfile>(key: K, value: BusinessProfile[K]) {
    setForm((old) => ({ ...old, [key]: value }));
  }

  async function uploadLogo(file: File) {
    if (active.current) return;
    active.current = true;
    setBusy(true);
    try {
      const path = await uploadBusinessLogo(file);
      const { data, error } = await getSupabase().storage.from("invoices").createSignedUrl(path, 3600);
      if (error || !data?.signedUrl) throw new Error("Could not load the uploaded logo.");
      update("business_logo", path);
      setLogoUrl(data.signedUrl);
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
      const saved = await saveBusinessProfile(form);
      setForm(saved);
      queryClient.setQueryData(businessProfileKey, { ...saved, logoUrl });
      toast.success("Business profile saved.");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not save your business profile.");
    } finally {
      active.current = false;
      setBusy(false);
    }
  }

  if (existing.isLoading) return <p className="admin-card p-6">Loading…</p>;

  if (!loaded) return <div className="admin-card space-y-3 p-6"><p role="alert">Business Profile could not be loaded.</p><Button onClick={() => void existing.refetch()}>Try again</Button></div>;

  return (
    <>
      <PageHeader
        title="Business profile"
        description="Your brand defaults for every new invoice, plus invoice numbering and Terms & Conditions."
        actions={<Button onClick={() => void handleSave()} disabled={busy}>Save changes</Button>}
      />

      <div className="max-w-2xl space-y-6">
        <section className="admin-card space-y-4 p-5">
          <h2 className="font-semibold">Business identity</h2>
          <ImageField label="Logo" path={form.business_logo} onUpload={uploadLogo} />
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Business name"><Input value={form.business_name ?? ""} onChange={(e) => update("business_name", e.target.value)} /></Field>
            <Field label="Email"><Input value={form.business_email ?? ""} onChange={(e) => update("business_email", e.target.value)} /></Field>
            <Field label="Phone"><Input value={form.business_phone ?? ""} onChange={(e) => update("business_phone", e.target.value)} /></Field>
            <Field label="Address" className="sm:col-span-2"><Textarea rows={2} value={form.business_address ?? ""} onChange={(e) => update("business_address", e.target.value)} /></Field>
          </div>
          <p className="text-xs text-muted-foreground">Used to pre-fill the "Your business" section of every new invoice — still editable per invoice afterward.</p>
        </section>

        <section className="admin-card space-y-4 p-5">
          <h2 className="font-semibold">Invoice numbering</h2>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Prefix"><Input value={form.invoice_prefix ?? ""} onChange={(e) => update("invoice_prefix", e.target.value)} placeholder="INV-" /></Field>
            <Field label="Next number"><Input type="number" min={1} value={form.invoice_next_number ?? 1} onChange={(e) => update("invoice_next_number", Number(e.target.value))} /></Field>
          </div>
          <p className="text-xs text-muted-foreground">
            The next new invoice will use {form.invoice_prefix || ""}{form.invoice_next_number ?? 1}. Changing this only affects invoices created after you save.
          </p>
        </section>

        <section className="admin-card space-y-4 p-5">
          <h2 className="font-semibold">Terms &amp; conditions</h2>
          <Textarea
            aria-label="Invoice Terms & Conditions"
            rows={10}
            value={form.terms_and_conditions ?? ""}
            onChange={(e) => update("terms_and_conditions", e.target.value)}
            placeholder="Payment is due within the agreed terms. Late payments may incur..."
          />
          <p className="text-xs text-muted-foreground">
            Shown as a second page on every invoice PDF — logo and business name come from this profile, always up to date.
          </p>
        </section>
      </div>
    </>
  );
}
