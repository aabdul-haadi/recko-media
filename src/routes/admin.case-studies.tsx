import { createFileRoute } from "@tanstack/react-router";
import { CaseStudiesAdminPage } from "@/components/admin/CaseStudiesAdminPage";

export const Route = createFileRoute("/admin/case-studies")({
  component: CaseStudiesAdminPage,
});
