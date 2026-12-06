import { createFileRoute } from "@tanstack/react-router";
import { InvoiceEditorPage } from "@/components/admin/invoices/InvoiceEditorPage";

export const Route = createFileRoute("/admin/invoices/$id")({
  component: () => {
    const { id } = Route.useParams();
    return <InvoiceEditorPage id={id} />;
  },
});
