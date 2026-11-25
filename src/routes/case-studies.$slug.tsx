import { createFileRoute } from "@tanstack/react-router";
import { CaseStudyDetailPage } from "@/components/pages/CaseStudyDetailPage";

export const Route = createFileRoute("/case-studies/$slug")({
  head: ({ params }) => ({
    meta: [
      { title: `${params.slug.replace(/-/g, " ").replace(/\b\w/g, (letter) => letter.toUpperCase())} | ReckoMEDIA` },
      { name: "description", content: "Published case study and project story from ReckoMEDIA." },
      { name: "robots", content: "index,follow" },
      { property: "og:type", content: "article" },
    ],
  }),
  component: () => {
    const { slug } = Route.useParams();
    return <CaseStudyDetailPage slug={slug} />;
  },
});
