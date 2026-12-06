import { useRef, useState } from "react";
import { Link, useNavigate } from "@tanstack/react-router";
import { Copy, Pencil, Trash, WarningCircle } from "@phosphor-icons/react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useQueryClient } from "@tanstack/react-query";
import {
  deleteInvoice,
  duplicateInvoice,
  formatMoney,
  isPastDue,
  markOverdue,
  useInvoices,
  type Invoice,
  type InvoiceStatus,
} from "@/lib/invoices";
import { useBusinessProfile } from "@/lib/business-profile";
import { useConfirm } from "../confirm";
import { ErrorState, PageHeader } from "../shared";
import { InvoiceDownloadButton } from "./InvoiceDownloadButton";
import { SendInvoiceEmailDialog } from "./SendInvoiceEmailDialog";

const STATUS_TABS: { label: string; value: InvoiceStatus | "" }[] = [
  { label: "All", value: "" },
  { label: "Draft", value: "draft" },
  { label: "Sent", value: "sent" },
  { label: "Paid", value: "paid" },
  { label: "Overdue", value: "overdue" },
];

const STATUS_BADGE: Record<InvoiceStatus, string> = {
  draft: "bg-muted text-muted-foreground",
  sent: "bg-blue-100 text-blue-700",
  paid: "bg-green-100 text-green-700",
  overdue: "bg-red-100 text-red-700",
};

export function InvoicesAdminPage() {
  const confirm = useConfirm();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState<InvoiceStatus | "">("");
  const list = useInvoices(search, status);
  const items = list.data?.pages.flat() ?? [];
  const actionPending = useRef(false);
  const [busyId, setBusyId] = useState<string | null>(null);
  const businessProfile = useBusinessProfile();
  const termsAndConditions = businessProfile.data?.terms_and_conditions
    ? {
        text: businessProfile.data.terms_and_conditions,
        logoUrl: businessProfile.data.logoUrl,
        businessName: businessProfile.data.business_name,
      }
    : undefined;

  async function refresh() {
    await queryClient.invalidateQueries({ queryKey: ["invoices"] });
  }

  async function remove(item: Invoice) {
    if (!(await confirm({ title: "Delete this invoice?", description: `${item.invoice_number} — ${item.client_name}`, confirmLabel: "Delete" }))) return;
    if (actionPending.current) return;
    actionPending.current = true;
    setBusyId(item.id);
    try {
      await deleteInvoice(item);
      toast.success("Invoice deleted.");
      await refresh();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not delete this invoice.");
    } finally {
      actionPending.current = false;
      setBusyId(null);
    }
  }

  async function duplicate(item: Invoice) {
    if (actionPending.current) return;
    actionPending.current = true;
    setBusyId(item.id);
    try {
      const created = await duplicateInvoice(item);
      toast.success("Invoice duplicated as a new draft.");
      await refresh();
      await navigate({ to: "/admin-pannel/invoices/$id", params: { id: created.id } });
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not duplicate this invoice.");
    } finally {
      actionPending.current = false;
      setBusyId(null);
    }
  }

  async function markAsOverdue(item: Invoice) {
    if (actionPending.current) return;
    actionPending.current = true;
    setBusyId(item.id);
    try {
      await markOverdue(item);
      toast.success("Marked as overdue.");
      await refresh();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not update this invoice.");
    } finally {
      actionPending.current = false;
      setBusyId(null);
    }
  }

  return (
    <>
      <PageHeader
        title="Invoices"
        description="Create, send and track invoices."
        actions={
          <Button onClick={() => void navigate({ to: "/admin-pannel/invoices/$id", params: { id: "new" } })}>
            New invoice
          </Button>
        }
      />

      <div className="mb-4 flex flex-wrap items-center gap-3">
        <Input aria-label="Search invoices" placeholder="Search by invoice # or client…" value={search} onChange={(event) => setSearch(event.target.value)} className="max-w-sm" />
        <div className="flex flex-wrap gap-1">
          {STATUS_TABS.map((tab) => (
            <Button key={tab.label} type="button" size="sm" aria-pressed={status === tab.value} className="min-h-11" variant={status === tab.value ? "default" : "outline"} onClick={() => setStatus(tab.value)}>
              {tab.label}
            </Button>
          ))}
        </div>
      </div>

      {list.isLoading ? (
        <p className="admin-card p-6">Loading…</p>
      ) : list.error ? (
        <ErrorState error={list.error} />
      ) : (
        <div className="admin-card overflow-hidden">
          <div className="overflow-x-auto" role="region" aria-label="Invoices table" tabIndex={0}>
            <table className="w-full min-w-[40rem] text-left text-sm">
              <thead>
                <tr className="border-b">
                  <th className="p-4">Invoice</th>
                  <th className="p-4">Client</th>
                  <th className="p-4">Due</th>
                  <th className="p-4">Total</th>
                  <th className="p-4">Status</th>
                  <th className="p-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody>
                {items.map((item) => {
                  const overdueSuggested = isPastDue(item);
                  return (
                    <tr key={item.id} className="border-b last:border-0">
                      <td className="p-4">
                        <Link to="/admin-pannel/invoices/$id" params={{ id: item.id }} className="font-medium hover:underline">
                          {item.invoice_number}
                        </Link>
                      </td>
                      <td className="p-4">{item.client_name}</td>
                      <td className="p-4">{item.due_date}</td>
                      <td className="p-4">{formatMoney(item.grand_total, item.currency)}</td>
                      <td className="p-4">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className={`rounded-full px-2 py-1 text-xs font-medium ${STATUS_BADGE[item.status]}`}>{item.status}</span>
                          {overdueSuggested && (
                            <Button type="button" size="sm" variant="outline" className="h-6 gap-1 px-2 text-xs text-destructive" disabled={Boolean(busyId)} onClick={() => void markAsOverdue(item)}>
                              <WarningCircle className="size-3.5" />
                              Mark overdue
                            </Button>
                          )}
                        </div>
                      </td>
                      <td className="p-4">
                        <div className="flex justify-end gap-1">
                          <SendInvoiceEmailDialog invoice={item} iconOnly />
                          <InvoiceDownloadButton invoice={item} termsAndConditions={termsAndConditions} variant="ghost" iconOnly />
                          <Button size="icon" variant="ghost" aria-label="Duplicate" disabled={Boolean(busyId)} onClick={() => void duplicate(item)}>
                            <Copy className="size-4" />
                          </Button>
                          <Button size="icon" variant="ghost" aria-label="Edit" asChild>
                            <Link to="/admin-pannel/invoices/$id" params={{ id: item.id }}>
                              <Pencil className="size-4" />
                            </Link>
                          </Button>
                          <Button size="icon" variant="ghost" aria-label="Delete" disabled={Boolean(busyId)} onClick={() => void remove(item)}>
                            <Trash className="size-4" />
                          </Button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          {list.hasNextPage && <Button className="m-4" variant="outline" disabled={list.isFetchingNextPage} onClick={() => void list.fetchNextPage()}>Load more invoices</Button>}
          {items.length === 0 && <p className="p-8 text-center text-muted-foreground">No invoices found.</p>}
        </div>
      )}
    </>
  );
}
