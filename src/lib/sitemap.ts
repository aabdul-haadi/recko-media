import { getSupabase, isSupabaseConfigured } from "@/lib/supabase";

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

export async function buildSitemapXml(origin: string): Promise<string> {
  const [caseStudies, blogPosts] = await Promise.all([
    publishedSlugs("case_studies"),
    publishedSlugs("blog_posts"),
  ]);

  const entries = [
    ...STATIC_PATHS.map((path) => urlEntry(origin, path)),
    ...caseStudies.map((row) => urlEntry(origin, `/case-studies/${row.slug}`, row.updated_at)),
    ...blogPosts.map((row) => urlEntry(origin, `/blog/${row.slug}`, row.updated_at)),
  ];

  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${entries.join("\n")}\n</urlset>\n`;
}
