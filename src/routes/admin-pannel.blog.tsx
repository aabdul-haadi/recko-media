import { createFileRoute } from "@tanstack/react-router";
import { BlogAdminPage } from "@/components/admin/BlogAdminPage";

export const Route = createFileRoute("/admin-pannel/blog")({
  component: BlogAdminPage,
});
