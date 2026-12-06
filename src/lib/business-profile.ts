import { useEffect } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { getSupabase, isSupabaseConfigured } from "@/lib/supabase";
import { DEFAULT_INVOICE_TERMS, resolveInvoiceTerms } from "@/lib/invoice-terms";
import { signStoragePaths } from "@/lib/storage-signing";
import { uploadInvoiceLogo } from "@/lib/invoices";

export type BusinessProfile = {
  id: "default";
  business_name: string;
  business_address: string;
  business_email: string;
  business_phone: string;
  business_logo: string;
  terms_and_conditions: string;
  invoice_prefix: string;
  invoice_next_number: number;
  created_at: string;
  updated_at: string;
};
export type BusinessProfileCard = BusinessProfile & { logoUrl?: string };

export const businessProfileKey = ["business-profile"];

export function emptyBusinessProfile(): Partial<BusinessProfile> {
  return {
    business_name: "",
    business_address: "",
    business_email: "",
    business_phone: "",
    business_logo: "",
    terms_and_conditions: DEFAULT_INVOICE_TERMS,
    invoice_prefix: "",
    invoice_next_number: 1,
  };
}

export function validateBusinessProfile(value: Partial<BusinessProfile>): string | null {
  if ((value.invoice_prefix ?? "").length > 20) return "Invoice prefix is too long.";
  if (!(Number(value.invoice_next_number ?? 1) >= 1)) return "Next invoice number must be at least 1.";
  if ((value.terms_and_conditions ?? "").length > 10000) return "Terms & conditions text is too long.";
  return null;
}

async function withUrl(row: BusinessProfile): Promise<BusinessProfileCard> {
  const urls = await signStoragePaths(getSupabase(), "invoices", [row.business_logo]).catch(() => new Map<string, string>());
  return { ...row, logoUrl: urls.get(row.business_logo) || "" };
}

export async function fetchBusinessProfile(): Promise<BusinessProfileCard | null> {
  if (!isSupabaseConfigured()) return null;
  const { data, error } = await getSupabase().from("business_profile").select("*").eq("id", "default").maybeSingle();
  if (error) throw error;
  if (!data) return null;
  return withUrl({ ...(data as BusinessProfile), terms_and_conditions: resolveInvoiceTerms(data.terms_and_conditions) });
}

export function useBusinessProfile(initialData?: BusinessProfileCard | null) {
  const client = useQueryClient();
  useEffect(() => {
    if (!isSupabaseConfigured()) return;
    const supabase = getSupabase();
    let timer: ReturnType<typeof setTimeout>;
    const channel = supabase
      .channel("business-profile-admin")
      .on("postgres_changes", { event: "*", schema: "public", table: "business_profile" }, () => {
        clearTimeout(timer);
        timer = setTimeout(() => void client.invalidateQueries({ queryKey: businessProfileKey }), 300);
      })
      .subscribe();
    return () => {
      clearTimeout(timer);
      void supabase.removeChannel(channel);
    };
  }, [client]);

  return useQuery({
    queryKey: businessProfileKey,
    queryFn: fetchBusinessProfile,
    staleTime: 30_000,
    ...(initialData !== undefined ? { initialData } : {}),
  });
}

export async function saveBusinessProfile(value: Partial<BusinessProfile>): Promise<BusinessProfile> {
  const error = validateBusinessProfile(value);
  if (error) throw new Error(error);
  const { data, error: saveError } = await getSupabase()
    .from("business_profile")
    .update({
      business_name: value.business_name,
      business_address: value.business_address,
      business_email: value.business_email,
      business_phone: value.business_phone,
      business_logo: value.business_logo,
      terms_and_conditions: resolveInvoiceTerms(value.terms_and_conditions),
      invoice_prefix: value.invoice_prefix,
      invoice_next_number: value.invoice_next_number,
    })
    .eq("id", "default")
    .eq("updated_at", value.updated_at)
    .select("*")
    .single();
  if (saveError) throw new Error("This was changed elsewhere. Reload and try again.");
  return data as BusinessProfile;
}

export async function uploadBusinessLogo(file: File): Promise<string> {
  return uploadInvoiceLogo(file, "business-profile");
}

export async function allocateNextInvoiceNumber(): Promise<string> {
  const { data, error } = await getSupabase().rpc("next_invoice_number");
  if (error) throw new Error("Could not allocate the next invoice number.");
  return data as string;
}
