import type { SupabaseClient } from "@supabase/supabase-js";

/**
 * Resolves temporary signed URLs for one or more private storage paths in one round trip.
 * Shared by browser code (invoices.ts, business-profile.ts) and the server email endpoint,
 * which needs its own request-scoped client rather than the browser singleton.
 */
export async function signStoragePaths(
  supabase: SupabaseClient,
  bucket: string,
  paths: string[],
  expiresInSeconds = 3600,
): Promise<Map<string, string>> {
  const unique = [...new Set(paths.filter(Boolean))];
  if (!unique.length) return new Map();
  const { data, error } = await supabase.storage.from(bucket).createSignedUrls(unique, expiresInSeconds);
  if (error) throw error;
  const map = new Map<string, string>();
  for (const item of data ?? []) {
    if (item.path && item.signedUrl) map.set(item.path, item.signedUrl);
  }
  return map;
}
