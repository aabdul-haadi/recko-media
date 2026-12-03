import { createFileRoute, Outlet, useChildMatches } from "@tanstack/react-router";
import { CaseStudiesPage } from "@/components/pages/CaseStudiesPage";

export const Route = createFileRoute("/case-studies")({
  head: () => ({
    meta: [
      { title: "Case Studies | ReckoMEDIA" },
      { name: "description", content: "Explore demonstration and published case studies from ReckoMEDIA covering branding, web design, marketing, automation, and development." },
      { property: "og:title", content: "Case Studies | ReckoMEDIA" },
      { property: "og:description", content: "Explore real project stories and creative work from ReckoMEDIA." },
      { property: "og:type", content: "website" },
    ],
  }),
  component: () => {
    const hasDetail = useChildMatches({ select: (matches) => matches.length > 0 });
    return hasDetail ? <Outlet /> : <CaseStudiesPage />;
  },
});
