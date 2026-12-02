import { createFileRoute } from "@tanstack/react-router";
import { BlogDetailPage } from "@/components/pages/BlogDetailPage";

export const Route = createFileRoute("/blog/$slug")({
  head: ({ params }) => ({
    meta: [
      { title: `${params.slug.replace(/-/g, " ").replace(/\b\w/g, (letter) => letter.toUpperCase())} | ReckoMEDIA` },
      { name: "description", content: "Blog post from ReckoMEDIA." },
      { name: "robots", content: "index,follow" },
      { property: "og:type", content: "article" },
    ],
  }),
  component: () => {
    const { slug } = Route.useParams();
    return <BlogDetailPage slug={slug} />;
  },
});
