import { createFileRoute } from "@tanstack/react-router";
import { ServicesPage } from "@/components/pages/ServicesPage";
import { canonicalLink } from "@/lib/content/seo";

const title = "Social Media & Digital Marketing Services | ReckoMEDIA";
const description = "Meta Ads, Google Ads, SEO, lead generation, website design and CRM automation from ReckoMEDIA — performance marketing services built to grow your business.";

export const Route = createFileRoute("/services")({
  head: () => ({
    meta: [
      { title },
      { name: "description", content: description },
      { property: "og:title", content: title },
      { property: "og:description", content: description },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
    links: [canonicalLink("/services")],
  }),
  component: ServicesPage,
});
