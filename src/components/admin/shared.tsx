import { cloneElement, isValidElement, useId, type ReactNode } from "react";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";

import { cn } from "@/lib/utils";
import type { InquiryPriority, InquiryStatus } from "@/lib/admin/types";
import { statusLabel } from "@/lib/admin/types";

export const PAGE_SIZE = 20;

export function PageHeader({ title, description, actions }: { title: string; description?: string; actions?: ReactNode }) {
  return (
    <div className="mb-4 flex flex-wrap items-end justify-between gap-3 sm:mb-6">
      <div className="min-w-0">
        <h1 className="admin-gradient-text text-xl font-bold tracking-tight sm:text-2xl">{title}</h1>
        {description && <p className="mt-0.5 text-xs text-muted-foreground sm:text-sm">{description}</p>}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
    </div>
  );
}

const statusStyles: Record<InquiryStatus, string> = {
  new: "bg-blue-500/15 text-blue-700 dark:text-blue-300",
  in_progress: "bg-amber-500/15 text-amber-700 dark:text-amber-300",
  responded: "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300",
  closed: "bg-muted text-muted-foreground",
};

export function StatusBadge({ status }: { status: InquiryStatus }) {
  return <Badge variant="secondary" className={cn("font-medium", statusStyles[status])}>{statusLabel[status]}</Badge>;
}

const priorityStyles: Record<InquiryPriority, string> = {
  low: "text-muted-foreground",
  normal: "text-foreground",
  high: "text-amber-600",
  urgent: "text-red-600 font-semibold",
};

export function PriorityText({ priority }: { priority: InquiryPriority }) {
  return <span className={cn("text-sm capitalize", priorityStyles[priority])}>{priority}</span>;
}

export function formatDateTime(value: string | null) {
  if (!value) return "—";
  return new Date(value).toLocaleString(undefined, { dateStyle: "medium", timeStyle: "short" });
}

export function formatDate(value: string | null) {
  if (!value) return "—";
  return new Date(value).toLocaleDateString(undefined, { dateStyle: "medium" });
}

/** Converts a stored ISO timestamp to the value format of <input type="datetime-local">. */
export function toLocalInput(value: string | null) {
  if (!value) return "";
  const d = new Date(value);
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

export function fromLocalInput(value: string) {
  return value ? new Date(value).toISOString() : null;
}

export function Pager({ page, total, onPage, loading = false }: { page: number; total: number; onPage: (page: number) => void; loading?: boolean }) {
  const pages = Math.max(1, Math.ceil(total / PAGE_SIZE));
  // While the first page is still loading, show shapes instead of a misleading "No results".
  if (loading) {
    return (
      <div className="flex items-center justify-between gap-3 pt-4" aria-hidden="true">
        <Skeleton className="h-4 w-24" />
        <Skeleton className="h-8 w-52" />
      </div>
    );
  }
  return (
    <div className="flex items-center justify-between gap-3 pt-4 text-sm text-muted-foreground">
      <span>{total === 0 ? "No results" : `${page * PAGE_SIZE + 1}–${Math.min(total, (page + 1) * PAGE_SIZE)} of ${total}`}</span>
      <div className="flex items-center gap-2">
        <Button variant="outline" size="sm" disabled={page === 0} onClick={() => onPage(page - 1)}>Previous</Button>
        <span>Page {page + 1} of {pages}</span>
        <Button variant="outline" size="sm" disabled={page + 1 >= pages} onClick={() => onPage(page + 1)}>Next</Button>
      </div>
    </div>
  );
}

export function EmptyState({ title, hint }: { title: string; hint?: string }) {
  return (
    <div className="rounded-2xl border border-dashed border-indigo-200 bg-indigo-50/40 p-8 text-center sm:p-10">
      <p className="font-medium">{title}</p>
      {hint && <p className="mt-1 text-sm text-muted-foreground">{hint}</p>}
    </div>
  );
}

export function ErrorState({ error }: { error: unknown }) {
  return (
    <p role="alert" className="rounded-2xl border border-destructive/40 bg-destructive/10 p-4 text-sm">
      {error instanceof Error ? error.message : "Something went wrong loading this data."}
    </p>
  );
}

/**
 * Returns the value only when it is a plain http(s) URL, otherwise null. Visitor-supplied URLs
 * (such as an inquiry's page_url) reach the database unvalidated through the public RPC, so they
 * must never be placed in an href as-is (javascript:, data:, vbscript: would run in the admin session).
 */
export function safeHttpUrl(value: unknown): string | null {
  if (typeof value !== "string") return null;
  const text = value.trim();
  if (!/^https?:\/\//i.test(text)) return null;
  try {
    const url = new URL(text);
    return url.protocol === "http:" || url.protocol === "https:" ? url.href : null;
  } catch {
    return null;
  }
}

/** Escapes a value for CSV and neutralises spreadsheet formula injection. */
export function csvCell(value: unknown) {
  let text = value == null ? "" : String(value);
  if (/^[=+\-@\t\r]/.test(text)) text = `'${text}`;
  return `"${text.replace(/"/g, '""')}"`;
}

export function downloadCsv(filename: string, rows: unknown[][]) {
  const blob = new Blob([rows.map((r) => r.map(csvCell).join(",")).join("\r\n")], { type: "text/csv;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

export function Field({ label, className = "", children }: { label?: string | undefined; className?: string; children: ReactNode }) {
  const id = useId();
  if (label && isValidElement<{ id?: string }>(children) &&
      (children.type === Input || children.type === Textarea || children.type === "input" || children.type === "select" || children.type === "textarea")) {
    const controlId = children.props.id ?? id;
    return <div className={className}><Label htmlFor={controlId} className="mb-1.5 block">{label}</Label>{cloneElement(children, { id: controlId })}</div>;
  }
  return (
    <div className={className} role={label ? "group" : undefined} aria-labelledby={label ? id : undefined}>
      {label && <span id={id} className="mb-1.5 block text-sm font-medium">{label}</span>}
      {children}
    </div>
  );
}

export function ImageField({ label, path, onUpload }: { label: string; path?: string | undefined; onUpload: (file: File) => void }) {
  return (
    <Field label={label}>
      <div className="flex min-h-24 min-w-0 flex-wrap items-center gap-3 rounded border p-3">
        {path ? <div className="truncate text-xs"><span className="block text-muted-foreground">Uploaded</span>{path}</div> : <span className="text-sm text-muted-foreground">No logo uploaded</span>}
        <input aria-label={`Upload ${label}`} className="min-h-11 w-full min-w-0 max-w-full text-sm sm:w-auto" type="file" accept="image/png,image/jpeg,image/webp,image/svg+xml" onChange={(event) => { const file = event.target.files?.[0]; if (file) onUpload(file); event.target.value = ""; }} />
      </div>
    </Field>
  );
}
