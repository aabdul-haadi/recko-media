import { useEffect } from "react";
import { useInfiniteQuery, useQuery, useQueryClient } from "@tanstack/react-query";
import { getSupabase, isSupabaseConfigured } from "@/lib/supabase";

export type CaseMetric = { label: string; value: string };
export type CaseStudy = {
  id: string;
  title: string;
  slug: string;
  client_name: string;
  industry: string;
  category: string;
  short_description: string;
  overview: string;
  challenge: string;
  objectives: string;
  strategy: string;
  execution: string;
  services: string[];
  results: string;
  metrics: CaseMetric[];
  testimonial: string;
  testimonial_attribution: string;
  cover_image: string;
  featured_image: string;
  gallery: string[];
  duration: string;
  completion_date: string | null;
  status: "draft" | "published";
  is_featured: boolean;
  display_order: number;
  seo_title: string;
  seo_description: string;
  created_at: string;
  updated_at: string;
  published_at: string | null;
};
export type CaseStudyCard = CaseStudy & { coverUrl?: string; featuredUrl?: string; galleryUrls: string[] };

export const caseStudiesKey = ["case-studies"];
export const PAGE_SIZE = 24;

export function slugify(value: string) {
  return value
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 140);
}

export function validateCaseStudy(value: Partial<CaseStudy>) {
  if (!value.title?.trim()) throw new Error("Project title is required.");
  if (!value.slug?.trim()) throw new Error("A URL slug is required.");
  if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(value.slug)) {
    throw new Error("Slug may contain only lowercase letters, numbers, and hyphen separators.");
  }
  if ((value.title?.length ?? 0) > 200 || (value.short_description?.length ?? 0) > 500) {
    throw new Error("Project title or short description is too long.");
  }
}

async function signPaths(paths: string[]) {
  const unique = [...new Set(paths.filter(Boolean))];
  if (!unique.length) return new Map<string, string>();
  const supabase = getSupabase();
  const { data, error } = await supabase.storage.from("case-studies").createSignedUrls(unique, 3600);
  if (error) throw error;
  return new Map((data ?? []).map((item) => [item.path, item.signedUrl]));
}

async function withUrls(items: CaseStudy[], includeGallery = true): Promise<CaseStudyCard[]> {
  const allPaths = items.flatMap((item) => [
    item.cover_image,
    item.featured_image,
    ...(includeGallery ? item.gallery : []),
  ]);
  const urls = await signPaths(allPaths).catch(() => new Map<string, string>());
  return items.map((item) => ({
    ...item,
    coverUrl: urls.get(item.cover_image) || "",
    featuredUrl: urls.get(item.featured_image) || "",
    galleryUrls: includeGallery ? item.gallery.map((path) => urls.get(path) || "").filter(Boolean) : [],
  }));
}

/** Plain (non-hook) fetch for the public list's first page — used by the route loader for SSR. */
export async function fetchCaseStudiesFirstPage(category = ""): Promise<CaseStudyCard[]> {
  if (!isSupabaseConfigured()) return [];
  let query = getSupabase()
    .from("case_studies")
    .select("*")
    .eq("status", "published")
    .order("display_order")
    .order("id")
    .range(0, PAGE_SIZE - 1);
  if (category) query = query.eq("category", category);
  const { data, error } = await query;
  if (error) return [];
  return withUrls((data ?? []) as CaseStudy[], false);
}

/** Plain (non-hook) fetch for one published case study by slug — used by the route loader for SSR. */
export async function fetchCaseStudyBySlug(slug: string): Promise<CaseStudyCard | null> {
  if (!isSupabaseConfigured() || !slug) return null;
  const { data, error } = await getSupabase()
    .from("case_studies")
    .select("*")
    .eq("slug", slug)
    .eq("status", "published")
    .maybeSingle();
  if (error || !data) return null;
  const [item] = await withUrls([data as CaseStudy]);
  return item ?? null;
}

export function useCaseStudies(admin = false, search = "", category = "", initialFirstPage?: CaseStudyCard[]) {
  const client = useQueryClient();
  useEffect(() => {
    if (admin || !isSupabaseConfigured()) return;
    const supabase = getSupabase();
    let timer: ReturnType<typeof setTimeout>;
    const channel = supabase
      .channel("case-studies-public")
      .on("postgres_changes", { event: "*", schema: "public", table: "case_studies" }, () => {
        clearTimeout(timer);
        timer = setTimeout(() => void client.invalidateQueries({ queryKey: caseStudiesKey }), 300);
      })
      .subscribe();
    return () => {
      clearTimeout(timer);
      void supabase.removeChannel(channel);
    };
  }, [admin, client]);

  return useInfiniteQuery({
    queryKey: ["case-studies", admin ? "admin" : "public", search, category],
    initialPageParam: 0,
    staleTime: 60_000,
    ...(initialFirstPage && !admin && !search
      ? { initialData: { pages: [initialFirstPage], pageParams: [0] } }
      : {}),
    queryFn: async ({ pageParam }) => {
      if (!isSupabaseConfigured()) return [];
      let query = getSupabase()
        .from("case_studies")
        .select("*")
        .order("display_order")
        .order("id")
        .range(pageParam, pageParam + PAGE_SIZE - 1);
      if (!admin) query = query.eq("status", "published");
      if (search) query = query.ilike("title", `%${search.replace(/[%_,]/g, "").slice(0, 100)}%`);
      if (category) query = query.eq("category", category);
      const { data, error } = await query;
      if (error) throw new Error("Could not load case studies. Check your connection and try again.");
      return withUrls((data ?? []) as CaseStudy[], admin);
    },
    getNextPageParam: (last, pages) =>
      last.length === PAGE_SIZE ? pages.length * PAGE_SIZE : undefined,
  });
}

export function useCaseStudy(slug: string, initialData?: CaseStudyCard | null) {
  return useQuery({
    queryKey: ["case-studies", "detail", slug],
    enabled: Boolean(slug) && isSupabaseConfigured(),
    ...(initialData !== undefined ? { initialData } : {}),
    queryFn: async () => {
      const { data, error } = await getSupabase()
        .from("case_studies")
        .select("*")
        .eq("slug", slug)
        .eq("status", "published")
        .maybeSingle();
      if (error) throw new Error("Could not load this case study.");
      if (!data) return null;
      const [item] = await withUrls([data as CaseStudy]);
      return item;
    },
  });
}

export function useCaseStudyCategories() {
  return useQuery({
    queryKey: ["case-studies", "categories"],
    staleTime: 60_000,
    queryFn: async () => {
      if (!isSupabaseConfigured()) return [];
      const { data, error } = await getSupabase().rpc("case_study_categories");
      if (error) throw error;
      return (data ?? []) as string[];
    },
  });
}

export function emptyCaseStudy(): Partial<CaseStudy> {
  return {
    title: "",
    slug: "",
    client_name: "",
    industry: "",
    category: "",
    short_description: "",
    overview: "",
    challenge: "",
    objectives: "",
    strategy: "",
    execution: "",
    services: [],
    results: "",
    metrics: [],
    testimonial: "",
    testimonial_attribution: "",
    cover_image: "",
    featured_image: "",
    gallery: [],
    duration: "",
    completion_date: null,
    status: "draft",
    is_featured: false,
    display_order: 0,
    seo_title: "",
    seo_description: "",
  };
}

export async function uploadCaseStudyImage(file: File) {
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
    .from("case-studies")
    .upload(path, file, { cacheControl: "3600", upsert: false, contentType: file.type });
  if (error) throw error;
  return path;
}

export async function saveCaseStudy(value: Partial<CaseStudy>) {
  validateCaseStudy(value);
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
      .from("case_studies")
      .update(payload)
      .eq("id", value.id)
      .eq("updated_at", value.updated_at)
      .select("*")
      .single();
    if (error) throw new Error(error.message.includes("duplicate") ? "This slug is already in use." : "This case study changed or could not be saved.");
    return data as CaseStudy;
  }
  const { data, error } = await supabase
    .from("case_studies")
    .insert(payload)
    .select("*")
    .single();
  if (error) throw new Error(error.message.includes("duplicate") ? "This slug is already in use." : "Could not create this case study.");
  return data as CaseStudy;
}

export async function deleteCaseStudy(item: CaseStudy) {
  const paths = [item.cover_image, item.featured_image, ...item.gallery].filter(Boolean);
  const { error } = await getSupabase()
    .from("case_studies")
    .delete()
    .eq("id", item.id)
    .eq("updated_at", item.updated_at);
  if (error) throw error;
  if (paths.length) await getSupabase().storage.from("case-studies").remove(paths);
}
