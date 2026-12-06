import { createFileRoute } from "@tanstack/react-router";
import { ContactsPage } from "@/components/admin/ContactsPage";

export const Route = createFileRoute("/admin-pannel/contacts")({
  validateSearch: (search: Record<string, unknown>) => ({
    q: typeof search["q"] === "string" ? search["q"] : "",
  }),
  component: ContactsPage,
});
