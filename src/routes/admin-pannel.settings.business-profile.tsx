import { createFileRoute } from "@tanstack/react-router";
import { BusinessProfilePage } from "@/components/admin/business-profile/BusinessProfilePage";

export const Route = createFileRoute("/admin-pannel/settings/business-profile")({
  component: BusinessProfilePage,
});
