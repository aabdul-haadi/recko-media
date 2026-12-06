import { createFileRoute, Outlet, useChildMatches } from "@tanstack/react-router";
import { InvoicesAdminPage } from "@/components/admin/invoices/InvoicesAdminPage";

// /admin-pannel/invoices/$id matches this route too (file-based nesting, same as blog.tsx/blog.$slug.tsx) —
// without this guard, visiting the editor would render the list page's content stacked underneath it.
export const Route = createFileRoute("/admin-pannel/invoices")({
  component: () => {
    const hasDetail = useChildMatches({ select: (matches) => matches.length > 0 });
    return hasDetail ? <Outlet /> : <InvoicesAdminPage />;
  },
});
