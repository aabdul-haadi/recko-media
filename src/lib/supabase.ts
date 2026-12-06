import { createClient, type SupabaseClient } from "@supabase/supabase-js";

let client: SupabaseClient | null = null;

export function isSupabaseConfigured() {
  return Boolean(import.meta.env["VITE_SUPABASE_URL"] && import.meta.env["VITE_SUPABASE_PUBLISHABLE_KEY"]);
}

/**
 * Browser Supabase client using the public anon key only. All access control is enforced by
 * Row Level Security in the database; never place a service-role key in this app.
 * Created lazily so server rendering of public pages never fails when env vars are missing.
 */
export function getSupabase(): SupabaseClient {
  if (client) return client;
  const url = import.meta.env["VITE_SUPABASE_URL"] as string | undefined;
  const key = import.meta.env["VITE_SUPABASE_PUBLISHABLE_KEY"] as string | undefined;
  if (!url || !key) {
    throw new Error(
      "Supabase is not configured. Set VITE_SUPABASE_URL and VITE_SUPABASE_PUBLISHABLE_KEY (see .env.example).",
    );
  }
  client = createClient(url, key, {
    global: {
      fetch: (input, init) => {
        const url = new URL(input instanceof Request ? input.url : String(input));
        const invoiceRequest = /^\/rest\/v1\/(?:invoices|business_profile|rpc\/next_invoice_number)$/.test(url.pathname)
          || /^\/storage\/v1\/object\/(?:sign\/)?invoices(?:\/|$)/.test(url.pathname);
        if (!invoiceRequest) return fetch(input, init);
        const deadline = AbortSignal.timeout(30_000);
        const signal = init?.signal ?? (input instanceof Request ? input.signal : undefined);
        return fetch(input, { ...init, signal: signal ? AbortSignal.any([signal, deadline]) : deadline });
      },
    },
    auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true },
  });
  return client;
}
