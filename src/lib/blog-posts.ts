import { useEffect } from "react";
import { useInfiniteQuery, useQuery, useQueryClient } from "@tanstack/react-query";
import { getSupabase, isSupabaseConfigured } from "@/lib/supabase";

export type BlogPost = {
  id: string;
  title: string;
  slug: string;
  author: string;
  excerpt: string;
  body_html: string;
  cover_image: string;
  category: string;
  tags: string[];
  status: "draft" | "published";
  is_featured: boolean;
  display_order: number;
  seo_title: string;
  seo_description: string;
  created_at: string;
  updated_at: string;
  published_at: string | null;
};
export type BlogPostCard = BlogPost & { coverUrl?: string };

export const blogPostsKey = ["blog-posts"];
export const PAGE_SIZE = 24;

// Combining diacritical marks (U+0300–U+036F), stripped after NFKD normalization in slugify().
const DIACRITICS = new RegExp(`[${String.fromCharCode(0x300)}-${String.fromCharCode(0x36f)}]`, "g");

export function slugify(value: string) {
  return value
    .toLowerCase()
    .normalize("NFKD")
    .replace(DIACRITICS, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 140);
}

export function validateBlogPost(value: Partial<BlogPost>) {
  if (!value.title?.trim()) throw new Error("Post title is required.");
  if (!value.slug?.trim()) throw new Error("A URL slug is required.");
  if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(value.slug)) {
    throw new Error("Slug may contain only lowercase letters, numbers, and hyphen separators.");
  }
  if ((value.title?.length ?? 0) > 200 || (value.excerpt?.length ?? 0) > 500) {
    throw new Error("Post title or excerpt is too long.");
  }
}

async function signPaths(paths: string[]) {
  const unique = [...new Set(paths.filter(Boolean))];
  if (!unique.length) return new Map<string, string>();
  const { data, error } = await getSupabase().storage.from("blog").createSignedUrls(unique, 3600);
  if (error) throw error;
  return new Map((data ?? []).map((item) => [item.path, item.signedUrl]));
}

async function withUrls(items: BlogPost[]): Promise<BlogPostCard[]> {
  const urls = await signPaths(items.map((item) => item.cover_image)).catch(() => new Map<string, string>());
  return items.map((item) => ({ ...item, coverUrl: urls.get(item.cover_image) || "" }));
}

/** Plain (non-hook) fetch for the public list's first page — used by the route loader for SSR. */
export async function fetchBlogPostsFirstPage(category = ""): Promise<BlogPostCard[]> {
  if (!isSupabaseConfigured()) return [];
  let query = getSupabase()
    .from("blog_posts")
    .select("*")
    .eq("status", "published")
    .order("display_order")
    .order("id")
    .range(0, PAGE_SIZE - 1);
  if (category) query = query.eq("category", category);
  const { data, error } = await query;
  if (error) return [];
  return withUrls((data ?? []) as BlogPost[]);
}

/** Plain (non-hook) fetch for one published post by slug — used by the route loader for SSR. */
export async function fetchBlogPostBySlug(slug: string): Promise<BlogPostCard | null> {
  if (!isSupabaseConfigured() || !slug) return null;
  const { data, error } = await getSupabase()
    .from("blog_posts")
    .select("*")
    .eq("slug", slug)
    .eq("status", "published")
    .maybeSingle();
  if (error || !data) return null;
  const [item] = await withUrls([data as BlogPost]);
  return item ?? null;
}

export function useBlogPosts(admin = false, search = "", category = "", initialFirstPage?: BlogPostCard[]) {
  const client = useQueryClient();
  useEffect(() => {
    if (admin || !isSupabaseConfigured()) return;
    const supabase = getSupabase();
    let timer: ReturnType<typeof setTimeout>;
    const channel = supabase
      .channel("blog-posts-public")
      .on("postgres_changes", { event: "*", schema: "public", table: "blog_posts" }, () => {
        clearTimeout(timer);
        timer = setTimeout(() => void client.invalidateQueries({ queryKey: blogPostsKey }), 300);
      })
      .subscribe();
    return () => {
      clearTimeout(timer);
      void supabase.removeChannel(channel);
    };
  }, [admin, client]);

  return useInfiniteQuery({
    queryKey: ["blog-posts", admin ? "admin" : "public", search, category],
    initialPageParam: 0,
    staleTime: 60_000,
    ...(initialFirstPage && !admin && !search
      ? { initialData: { pages: [initialFirstPage], pageParams: [0] } }
      : {}),
    queryFn: async ({ pageParam }) => {
      if (!isSupabaseConfigured()) return [];
      let query = getSupabase()
        .from("blog_posts")
        .select("*")
        .order("display_order")
        .order("id")
        .range(pageParam, pageParam + PAGE_SIZE - 1);
      if (!admin) query = query.eq("status", "published");
      if (search) query = query.ilike("title", `%${search.replace(/[%_,]/g, "").slice(0, 100)}%`);
      if (category) query = query.eq("category", category);
      const { data, error } = await query;
      if (error) throw new Error("Could not load blog posts. Check your connection and try again.");
      return withUrls((data ?? []) as BlogPost[]);
    },
    getNextPageParam: (last, pages) =>
      last.length === PAGE_SIZE ? pages.length * PAGE_SIZE : undefined,
  });
}

export function useBlogPost(slug: string, initialData?: BlogPostCard | null) {
  return useQuery({
    queryKey: ["blog-posts", "detail", slug],
    enabled: Boolean(slug) && isSupabaseConfigured(),
    ...(initialData !== undefined ? { initialData } : {}),
    queryFn: async () => {
      const { data, error } = await getSupabase()
        .from("blog_posts")
        .select("*")
        .eq("slug", slug)
        .eq("status", "published")
        .maybeSingle();
      if (error) throw new Error("Could not load this post.");
      if (!data) return null;
      const [item] = await withUrls([data as BlogPost]);
      return item;
    },
  });
}

export function useBlogCategories() {
  return useQuery({
    queryKey: ["blog-posts", "categories"],
    staleTime: 60_000,
    queryFn: async () => {
      if (!isSupabaseConfigured()) return [];
      const { data, error } = await getSupabase().rpc("blog_post_categories");
      if (error) throw error;
      return (data ?? []) as string[];
    },
  });
}

export function emptyBlogPost(): Partial<BlogPost> {
  return {
    title: "",
    slug: "",
    author: "",
    excerpt: "",
    body_html: "",
    cover_image: "",
    category: "",
    tags: [],
    status: "draft",
    is_featured: false,
    display_order: 0,
    seo_title: "",
    seo_description: "",
  };
}

export async function uploadBlogImage(file: File) {
  if (!["image/png", "image/jpeg", "image/webp"].includes(file.type)) {
    throw new Error("Choose a PNG, JPEG or WebP image.");
  }
  if (!file.size || file.size > 20 * 1024 * 1024) {
    throw new Error("Images must be smaller than 20 MB.");
  }
  const extension = file.type === "image/jpeg" ? "jpg" : file.type.split("/")[1];
  const path = `${crypto.randomUUID()}/${crypto.randomUUID()}.${extension}`;
  const { error } = await getSupabase()
    .storage
    .from("blog")
    .upload(path, file, { cacheControl: "3600", upsert: false, contentType: file.type });
  if (error) throw error;
  return path;
}

export async function saveBlogPost(value: Partial<BlogPost>) {
  validateBlogPost(value);
  const supabase = getSupabase();
  const payload = {
    ...value,
    published_at:
      value.status === "published"
        ? value.published_at ?? new Date().toISOString()
        : null,
  };
  if (value.id) {
    const { data, error } = await supabase
      .from("blog_posts")
      .update(payload)
      .eq("id", value.id)
      .eq("updated_at", value.updated_at)
      .select("*")
      .single();
    if (error) throw new Error(error.message.includes("duplicate") ? "This slug is already in use." : "This post changed or could not be saved.");
    return data as BlogPost;
  }
  const { data, error } = await supabase
    .from("blog_posts")
    .insert(payload)
    .select("*")
    .single();
  if (error) throw new Error(error.message.includes("duplicate") ? "This slug is already in use." : "Could not create this post.");
  return data as BlogPost;
}

export async function deleteBlogPost(item: BlogPost) {
  const { error } = await getSupabase()
    .from("blog_posts")
    .delete()
    .eq("id", item.id)
    .eq("updated_at", item.updated_at);
  if (error) throw error;
  if (item.cover_image) await getSupabase().storage.from("blog").remove([item.cover_image]);
}
