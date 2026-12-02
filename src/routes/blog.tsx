import { createFileRoute } from "@tanstack/react-router";
import { BlogPage } from "@/components/pages/BlogPage";

export const Route = createFileRoute("/blog")({
  head: () => ({
    meta: [
      { title: "Blog | ReckoMEDIA" },
      { name: "description", content: "Practical notes from ReckoMEDIA on performance marketing, web experiences and growth systems." },
      { property: "og:title", content: "Blog | ReckoMEDIA" },
      { property: "og:description", content: "Practical notes from ReckoMEDIA on performance marketing, web experiences and growth systems." },
      { property: "og:type", content: "website" },
    ],
  }),
  component: BlogPage,
});
