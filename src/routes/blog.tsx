import { createFileRoute, Outlet, useChildMatches } from "@tanstack/react-router";
import { BlogPage } from "@/components/pages/BlogPage";
import { fetchBlogPostsFirstPage } from "@/lib/blog-posts";
import { canonicalLink } from "@/lib/content/seo";

export const Route = createFileRoute("/blog")({
  loader: () => fetchBlogPostsFirstPage(),
  head: ({ matches }) => {
    // /blog/$slug matches this route too (file-based nesting); its own head() already sets a
    // more specific title/description/canonical, so skip this route's when a child is active —
    // otherwise both get merged and e.g. two <link rel="canonical"> tags land on one page.
    const isLeaf = matches.at(-1)?.routeId === Route.id;
    if (!isLeaf) return {};
    return {
      meta: [
        { title: "Blog | ReckoMEDIA" },
        { name: "description", content: "Practical notes from ReckoMEDIA on performance marketing, web experiences and growth systems." },
        { property: "og:title", content: "Blog | ReckoMEDIA" },
        { property: "og:description", content: "Practical notes from ReckoMEDIA on performance marketing, web experiences and growth systems." },
        { property: "og:type", content: "website" },
        { name: "twitter:card", content: "summary_large_image" },
      ],
      links: [canonicalLink("/blog")],
    };
  },
  component: () => {
    const hasDetail = useChildMatches({ select: (matches) => matches.length > 0 });
    const initialFirstPage = Route.useLoaderData();
    return hasDetail ? <Outlet /> : <BlogPage initialFirstPage={initialFirstPage} />;
  },
});
