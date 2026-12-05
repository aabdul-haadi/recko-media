import { createFileRoute, Outlet, useChildMatches } from "@tanstack/react-router";
import { CaseStudiesPage } from "@/components/pages/CaseStudiesPage";
import { fetchCaseStudiesFirstPage } from "@/lib/case-studies";
import { canonicalLink } from "@/lib/content/seo";

export const Route = createFileRoute("/case-studies")({
  loader: () => fetchCaseStudiesFirstPage(),
  head: ({ matches }) => {
    // /case-studies/$slug matches this route too (file-based nesting); its own head() already
    // sets a more specific title/description/canonical, so skip this route's when a child is
    // active — otherwise both get merged and e.g. two <link rel="canonical"> tags land on one page.
    const isLeaf = matches.at(-1)?.routeId === Route.id;
    if (!isLeaf) return {};
    return {
      meta: [
        { title: "Case Studies | ReckoMEDIA" },
        { name: "description", content: "Explore demonstration and published case studies from ReckoMEDIA covering branding, web design, marketing, automation, and development." },
        { property: "og:title", content: "Case Studies | ReckoMEDIA" },
        { property: "og:description", content: "Explore real project stories and creative work from ReckoMEDIA." },
        { property: "og:type", content: "website" },
        { name: "twitter:card", content: "summary_large_image" },
      ],
      links: [canonicalLink("/case-studies")],
    };
  },
  component: () => {
    const hasDetail = useChildMatches({ select: (matches) => matches.length > 0 });
    const initialFirstPage = Route.useLoaderData();
    return hasDetail ? <Outlet /> : <CaseStudiesPage initialFirstPage={initialFirstPage} />;
  },
});
