import { createFileRoute } from "@tanstack/react-router";
import { BlogDetailPage } from "@/components/pages/BlogDetailPage";
import { fetchBlogPostBySlug } from "@/lib/blog-posts";
import { canonicalLink, safeJsonLd, SITE_URL } from "@/lib/content/seo";

function humanize(slug: string) {
  return slug.replace(/-/g, " ").replace(/\b\w/g, (letter) => letter.toUpperCase());
}

export const Route = createFileRoute("/blog/$slug")({
  loader: ({ params }) => fetchBlogPostBySlug(params.slug),
  head: ({ params, loaderData: post }) => {
    const title = post ? `${post.seo_title || post.title} | ReckoMEDIA` : `${humanize(params.slug)} | ReckoMEDIA`;
    const description = post?.seo_description || post?.excerpt || "Blog post from ReckoMEDIA.";
    const image = post?.coverUrl;
    const meta = [
      { title },
      { name: "description", content: description },
      { name: "robots", content: post ? "index,follow" : "noindex,follow" },
      { property: "og:type", content: "article" },
      { property: "og:title", content: title },
      { property: "og:description", content: description },
      { name: "twitter:card", content: "summary_large_image" },
      ...(image ? [{ property: "og:image", content: image }, { name: "twitter:image", content: image }] : []),
    ];
    const scripts = post
      ? [
          {
            type: "application/ld+json",
            children: safeJsonLd({
              "@context": "https://schema.org",
              "@type": "BlogPosting",
              headline: post.title,
              description,
              image: image ? [image] : undefined,
              datePublished: post.published_at || post.created_at,
              dateModified: post.updated_at,
              author: { "@type": "Organization", name: post.author || "Recko Media" },
              publisher: { "@type": "Organization", name: "Recko Media", url: SITE_URL },
              mainEntityOfPage: `${SITE_URL}/blog/${params.slug}`,
            }),
          },
        ]
      : [];
    return { meta, scripts, links: [canonicalLink(`/blog/${params.slug}`)] };
  },
  component: () => {
    const { slug } = Route.useParams();
    const post = Route.useLoaderData();
    return <BlogDetailPage slug={slug} initialData={post} />;
  },
});
