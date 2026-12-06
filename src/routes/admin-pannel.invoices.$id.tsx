import { createFileRoute } from "@tanstack/react-router";
import { InvoiceEditorPage } from "@/components/admin/invoices/InvoiceEditorPage";

export const Route = createFileRoute("/admin-pannel/invoices/$id")({
  component: () => {
    const { id } = Route.useParams();
    return <InvoiceEditorPage key={id} id={id} />;
  },
});
