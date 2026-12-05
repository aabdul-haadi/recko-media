import { createFileRoute } from "@tanstack/react-router";
import { LegalPage } from "@/components/pages/LegalPage";
import type { SiteContent } from "@/lib/content/content";
import { pageHead } from "@/lib/content/seo";

export const Route = createFileRoute("/terms-conditions")({
  head: ({ matches }) => pageHead(matches[0]?.loaderData as SiteContent | undefined, { seo: "legal_terms_seo", path: "/terms-conditions" }),
  component: () => <LegalPage sectionKey="legal_terms" />,
});
