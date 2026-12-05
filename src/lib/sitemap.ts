import { getSupabase, isSupabaseConfigured } from "@/lib/supabase";
import { SITE_URL } from "@/lib/content/seo";

const STATIC_PATHS = [
  "/",
  "/about",
  "/services",
  "/portfolio",
  "/case-studies",
  "/blog",
  "/contact",
  "/privacy-policy",
  "/terms-conditions",
];

type SlugRow = { slug: string; updated_at: string | null };

async function publishedSlugs(table: string): Promise<SlugRow[]> {
  if (!isSupabaseConfigured()) return [];
  const { data, error } = await getSupabase()
    .from(table)
    .select("slug,updated_at")
    .eq("status", "published");
  if (error || !data) return [];
  return data as SlugRow[];
}

function urlEntry(origin: string, path: string, lastmod?: string | null) {
  const loc = `${origin}${path}`;
  return lastmod
    ? `  <url>\n    <loc>${loc}</loc>\n    <lastmod>${lastmod.slice(0, 10)}</lastmod>\n  </url>`
    : `  <url>\n    <loc>${loc}</loc>\n  </url>`;
}

/**
 * Always uses SITE_URL (not the request's own origin) so the sitemap stays on one canonical
 * host/protocol regardless of how the server is actually reached — confirmed live that the
 * request-derived origin resolves to plain http:// here, presumably because TLS is terminated
 * in front of the Node process (a reverse proxy) and the app only sees the internal request.
 */
export async function buildSitemapXml(): Promise<string> {
  const [caseStudies, blogPosts] = await Promise.all([
    publishedSlugs("case_studies"),
    publishedSlugs("blog_posts"),
  ]);

  const entries = [
    ...STATIC_PATHS.map((path) => urlEntry(SITE_URL, path)),
    ...caseStudies.map((row) => urlEntry(SITE_URL, `/case-studies/${row.slug}`, row.updated_at)),
    ...blogPosts.map((row) => urlEntry(SITE_URL, `/blog/${row.slug}`, row.updated_at)),
  ];

  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${entries.join("\n")}\n</urlset>\n`;
}
