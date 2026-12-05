import { createFileRoute } from "@tanstack/react-router";
import { CaseStudyDetailPage } from "@/components/pages/CaseStudyDetailPage";
import { fetchCaseStudyBySlug } from "@/lib/case-studies";
import { canonicalLink, safeJsonLd, SITE_URL } from "@/lib/content/seo";

function humanize(slug: string) {
  return slug.replace(/-/g, " ").replace(/\b\w/g, (letter) => letter.toUpperCase());
}

export const Route = createFileRoute("/case-studies/$slug")({
  loader: ({ params }) => fetchCaseStudyBySlug(params.slug),
  head: ({ params, loaderData: item }) => {
    const title = item ? `${item.seo_title || item.title} | ReckoMEDIA` : `${humanize(params.slug)} | ReckoMEDIA`;
    const description = item?.seo_description || item?.short_description || "Published case study and project story from ReckoMEDIA.";
    const image = item?.featuredUrl || item?.coverUrl;
    const meta = [
      { title },
      { name: "description", content: description },
      { name: "robots", content: item ? "index,follow" : "noindex,follow" },
      { property: "og:type", content: "article" },
      { property: "og:title", content: title },
      { property: "og:description", content: description },
      { name: "twitter:card", content: "summary_large_image" },
      ...(image ? [{ property: "og:image", content: image }, { name: "twitter:image", content: image }] : []),
    ];
    const scripts = item
      ? [
          {
            type: "application/ld+json",
            children: safeJsonLd({
              "@context": "https://schema.org",
              "@type": "Article",
              headline: item.title,
              description,
              image: image ? [image] : undefined,
              datePublished: item.published_at || item.created_at,
              dateModified: item.updated_at,
              author: { "@type": "Organization", name: "Recko Media" },
              publisher: { "@type": "Organization", name: "Recko Media", url: SITE_URL },
              mainEntityOfPage: `${SITE_URL}/case-studies/${params.slug}`,
            }),
          },
        ]
      : [];
    return { meta, scripts, links: [canonicalLink(`/case-studies/${params.slug}`)] };
  },
  component: () => {
    const { slug } = Route.useParams();
    const item = Route.useLoaderData();
    return <CaseStudyDetailPage slug={slug} initialData={item} />;
  },
});
