import { createFileRoute } from "@tanstack/react-router";
import { LegalPage } from "@/components/pages/LegalPage";
import type { SiteContent } from "@/lib/content/content";
import { pageHead } from "@/lib/content/seo";

export const Route = createFileRoute("/privacy-policy")({
  head: ({ matches }) => pageHead(matches[0]?.loaderData as SiteContent | undefined, { seo: "legal_privacy_seo", path: "/privacy-policy" }),
  component: () => <LegalPage sectionKey="legal_privacy" />,
});
