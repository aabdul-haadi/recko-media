import { useEffect, useState, type FormEvent, type ReactNode } from "react";
import { ArrowDown, ArrowUp, Copy, Eye, Pencil, Trash2, UploadCloud } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import {
  deleteCaseStudy,
  emptyCaseStudy,
  saveCaseStudy,
  slugify,
  uploadCaseStudyImage,
  useCaseStudies,
  type CaseStudy,
  type CaseStudyCard,
} from "@/lib/case-studies";
import { getSupabase } from "@/lib/supabase";
import { useQueryClient } from "@tanstack/react-query";
import { useConfirm } from "./confirm";
import { ErrorState, PageHeader } from "./shared";
import { RichTextEditor } from "./RichTextEditor";
import { sanitizeHtml } from "@/lib/sanitize-html";

const RICH_TEXT_FIELDS = ["overview", "challenge", "objectives", "strategy", "execution", "results", "testimonial"] as const;

export function CaseStudiesAdminPage() {
  const confirm = useConfirm();
  const queryClient = useQueryClient();
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("");
  const list = useCaseStudies(true, search, category);
  const items = list.data?.pages.flat() ?? [];
  const [editing, setEditing] = useState<Partial<CaseStudy> | null>(null);
  const [preview, setPreview] = useState<CaseStudyCard | null>(null);
  const [dirty, setDirty] = useState(false);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!dirty) return;
    const handler = (event: BeforeUnloadEvent) => {
      event.preventDefault();
      event.returnValue = "";
    };
    window.addEventListener("beforeunload", handler);
    return () => window.removeEventListener("beforeunload", handler);
  }, [dirty]);

  async function refresh() {
    await queryClient.invalidateQueries({ queryKey: ["case-studies"] });
  }

  function update<K extends keyof CaseStudy>(key: K, value: CaseStudy[K]) {
    setEditing((old) => ({ ...old, [key]: value }));
    setDirty(true);
  }

  async function submit(status: "draft" | "published") {
    if (!editing) return;
    setBusy(true);
    try {
      const sanitized = Object.fromEntries(RICH_TEXT_FIELDS.map((field) => [field, sanitizeHtml(editing[field] ?? "")]));
      await saveCaseStudy({ ...editing, ...sanitized, status });
      toast.success(status === "published" ? "Case study published." : "Draft saved.");
      setDirty(false);
      setEditing(null);
      await refresh();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not save this case study.");
    } finally {
      setBusy(false);
    }
  }

  async function remove(item: CaseStudy) {
    if (!(await confirm({ title: "Delete this case study?", description: item.title, confirmLabel: "Delete" }))) return;
    setBusy(true);
    try {
      await deleteCaseStudy(item);
      toast.success("Case study deleted.");
      await refresh();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not delete this case study.");
    } finally {
      setBusy(false);
    }
  }

  async function togglePublish(item: CaseStudy) {
    setBusy(true);
    try {
      const { error } = await getSupabase()
        .from("case_studies")
        .update({
          status: item.status === "published" ? "draft" : "published",
          published_at: item.status === "published" ? null : new Date().toISOString(),
        })
        .eq("id", item.id)
        .eq("updated_at", item.updated_at);
      if (error) throw error;
      toast.success(item.status === "published" ? "Case study unpublished." : "Case study published.");
      await refresh();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not update publication.");
    } finally {
      setBusy(false);
    }
  }

  async function toggleFeatured(item: CaseStudy) {
    setBusy(true);
    try {
      if (!item.is_featured) {
        await getSupabase().from("case_studies").update({ is_featured: false }).eq("is_featured", true);
      }
      const { error } = await getSupabase()
        .from("case_studies")
        .update({ is_featured: !item.is_featured })
        .eq("id", item.id);
      if (error) throw error;
      toast.success(item.is_featured ? "Removed from featured." : "Marked as featured.");
      await refresh();
    } finally {
      setBusy(false);
    }
  }

  async function move(item: CaseStudy, direction: -1 | 1) {
    const index = items.findIndex((row) => row.id === item.id);
    const other = items[index + direction];
    if (!other) return;
    setBusy(true);
    try {
      const { error } = await getSupabase().rpc("swap_case_study", {
        p_id: item.id,
        p_other: other.id,
        p_order: item.display_order,
        p_other_order: other.display_order,
      });
      if (error) throw error;
      await refresh();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not reorder case studies.");
    } finally {
      setBusy(false);
    }
  }

  async function duplicate(item: CaseStudy) {
    const { id: _id, ...copy } = item;
    setEditing({
      ...copy,
      title: `${item.title} (Copy)`,
      slug: slugify(`${item.slug}-copy`),
      status: "draft",
      is_featured: false,
      published_at: null,
    });
    setDirty(true);
  }

  async function upload(file: File, field: "cover_image" | "featured_image" | "gallery") {
    setBusy(true);
    try {
      const path = await uploadCaseStudyImage(file);
      if (field === "gallery") {
        setEditing((old) => ({ ...old, gallery: [...(old?.gallery ?? []), path] }));
      } else {
        update(field, path);
      }
      setDirty(true);
      toast.success("Image uploaded.");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not upload image.");
    } finally {
      setBusy(false);
    }
  }

  async function closeEditor() {
    if (dirty && !(await confirm({ title: "Discard unsaved changes?", description: "Unsaved case study edits will be lost.", confirmLabel: "Discard" }))) return;
    setEditing(null);
    setDirty(false);
  }

  return (
    <>
      <PageHeader
        title="Case studies"
        description="Create and manage published project stories."
        actions={<Button onClick={() => { setEditing(emptyCaseStudy()); setDirty(false); }}>New case study</Button>}
      />
      <div className="mb-4 flex flex-wrap gap-3">
        <Input aria-label="Search case studies" placeholder="Search case studies…" value={search} onChange={(event) => setSearch(event.target.value)} className="max-w-sm" />
        <Input aria-label="Filter category" placeholder="Category" value={category} onChange={(event) => setCategory(event.target.value)} className="max-w-xs" />
      </div>
      {list.isLoading ? <p className="admin-card p-6">Loading…</p> : list.error ? <ErrorState error={list.error} /> : (
        <div className="admin-card overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead><tr className="border-b"><th className="p-4">Project</th><th className="p-4">Category</th><th className="p-4">Status</th><th className="p-4 text-right">Actions</th></tr></thead>
              <tbody>
                {items.map((item, index) => (
                  <tr key={item.id} className="border-b last:border-0">
                    <td className="p-4"><strong>{item.title}</strong><div className="text-xs text-muted-foreground">/case-studies/{item.slug}</div></td>
                    <td className="p-4">{item.category || "—"}</td>
                    <td className="p-4"><span className="rounded-full border px-2 py-1 text-xs">{item.status}{item.is_featured ? " · Featured" : ""}</span></td>
                    <td className="p-4">
                      <div className="flex justify-end gap-1">
                        <Button size="icon" variant="ghost" aria-label="Move up" disabled={busy || index === 0} onClick={() => void move(item, -1)}><ArrowUp className="size-4" /></Button>
                        <Button size="icon" variant="ghost" aria-label="Move down" disabled={busy || index === items.length - 1} onClick={() => void move(item, 1)}><ArrowDown className="size-4" /></Button>
                        <Button size="icon" variant="ghost" aria-label="Preview" onClick={() => setPreview(item)}><Eye className="size-4" /></Button>
                        <Button size="icon" variant="ghost" aria-label="Duplicate" disabled={busy} onClick={() => void duplicate(item)}><Copy className="size-4" /></Button>
                        <Button size="icon" variant="ghost" aria-label="Edit" onClick={() => { setEditing({ ...item }); setDirty(false); }}><Pencil className="size-4" /></Button>
                        <Button size="icon" variant="ghost" aria-label={item.status === "published" ? "Unpublish" : "Publish"} disabled={busy} onClick={() => void togglePublish(item)}><UploadCloud className="size-4" /></Button>
                        <Button size="icon" variant="ghost" aria-label={item.is_featured ? "Remove featured" : "Feature"} disabled={busy} onClick={() => void toggleFeatured(item)}><span className={item.is_featured ? "text-acid" : ""}>★</span></Button>
                        <Button size="icon" variant="ghost" aria-label="Delete" disabled={busy} onClick={() => void remove(item)}><Trash2 className="size-4" /></Button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {items.length === 0 && <p className="p-8 text-center text-muted-foreground">No case studies found.</p>}
        </div>
      )}

      <Dialog open={Boolean(editing)} onOpenChange={(open) => { if (!open) void closeEditor(); }}>
        <DialogContent className="max-h-[90vh] max-w-4xl overflow-y-auto">
          <DialogHeader><DialogTitle>{editing?.id ? "Edit case study" : "New case study"}</DialogTitle><DialogDescription>Organize the project story and publishing details.</DialogDescription></DialogHeader>
          {editing && (
            <form onSubmit={(event: FormEvent) => { event.preventDefault(); void submit("draft"); }} className="space-y-8">
              <section className="grid gap-4 md:grid-cols-2">
                <Field label="Project title"><Input value={editing.title ?? ""} maxLength={200} onChange={(event) => update("title", event.target.value)} /></Field>
                <Field label="Client name"><Input value={editing.client_name ?? ""} maxLength={200} onChange={(event) => update("client_name", event.target.value)} /></Field>
                <Field label="URL slug"><Input value={editing.slug ?? ""} maxLength={140} onChange={(event) => update("slug", slugify(event.target.value))} /></Field>
                <Field label="Industry"><Input value={editing.industry ?? ""} maxLength={100} onChange={(event) => update("industry", event.target.value)} /></Field>
                <Field label="Category"><Input value={editing.category ?? ""} maxLength={100} onChange={(event) => update("category", event.target.value)} /></Field>
                <Field label="Duration"><Input value={editing.duration ?? ""} maxLength={100} onChange={(event) => update("duration", event.target.value)} /></Field>
                <Field label="Completion date"><Input type="date" value={editing.completion_date ?? ""} onChange={(event) => update("completion_date", event.target.value || null)} /></Field>
                <Field label="Display order"><Input type="number" value={editing.display_order ?? 0} onChange={(event) => update("display_order", Number(event.target.value))} /></Field>
                <Field label="Short description" className="md:col-span-2"><Textarea value={editing.short_description ?? ""} maxLength={500} onChange={(event) => update("short_description", event.target.value)} /></Field>
                <Field label="Full overview" className="md:col-span-2"><RichTextEditor value={editing.overview ?? ""} onChange={(html) => update("overview", html)} /></Field>
              </section>
              <section className="grid gap-4 md:grid-cols-2">
                <Field label="Client challenge"><RichTextEditor value={editing.challenge ?? ""} onChange={(html) => update("challenge", html)} /></Field>
                <Field label="Objectives"><RichTextEditor value={editing.objectives ?? ""} onChange={(html) => update("objectives", html)} /></Field>
                <Field label="Strategy"><RichTextEditor value={editing.strategy ?? ""} onChange={(html) => update("strategy", html)} /></Field>
                <Field label="Execution"><RichTextEditor value={editing.execution ?? ""} onChange={(html) => update("execution", html)} /></Field>
                <Field label="Services delivered (one per line)" className="md:col-span-2"><Textarea value={(editing.services ?? []).join("\n")} onChange={(event) => update("services", event.target.value.split("\n").map((value) => value.trim()).filter(Boolean).slice(0, 20))} /></Field>
              </section>
              <section className="grid gap-4 md:grid-cols-2">
                <Field label="Results"><RichTextEditor value={editing.results ?? ""} onChange={(html) => update("results", html)} /></Field>
                <Field label="Key metrics (Label | Value, one per line)">
                  <Textarea rows={4} value={(editing.metrics ?? []).map((metric) => `${metric.label} | ${metric.value}`).join("\n")} onChange={(event) => update("metrics", event.target.value.split("\n").map((line) => { const [label, ...rest] = line.split("|"); return { label: label?.trim() ?? "", value: rest.join("|").trim() }; }).filter((metric) => metric.label || metric.value))} />
                </Field>
                <Field label="Client testimonial"><RichTextEditor value={editing.testimonial ?? ""} onChange={(html) => update("testimonial", html)} /></Field>
                <Field label="Testimonial attribution"><Input value={editing.testimonial_attribution ?? ""} onChange={(event) => update("testimonial_attribution", event.target.value)} /></Field>
              </section>
              <section className="grid gap-4 md:grid-cols-2">
                <ImageField label="Cover image" path={editing.cover_image ?? ""} onUpload={(file) => { void upload(file, "cover_image"); }} />
                <ImageField label="Featured image" path={editing.featured_image ?? ""} onUpload={(file) => { void upload(file, "featured_image"); }} />
                <Field label="Gallery" className="md:col-span-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <input type="file" accept="image/png,image/jpeg,image/webp" disabled={busy} onChange={(event) => { const file = event.target.files?.[0]; if (file) void upload(file, "gallery"); event.target.value = ""; }} />
                    {(editing.gallery ?? []).map((path, index) => (
                      <div key={path} className="flex items-center gap-2 rounded border px-2 py-1 text-xs">
                        <span>Image {index + 1}</span>
                        <button type="button" aria-label="Remove gallery image" onClick={() => { update("gallery", (editing.gallery ?? []).filter((value) => value !== path)); }}>×</button>
                      </div>
                    ))}
                  </div>
                </Field>
              </section>
              <section className="grid gap-4 md:grid-cols-2">
                <Field label="SEO title"><Input value={editing.seo_title ?? ""} maxLength={200} onChange={(event) => update("seo_title", event.target.value)} /></Field>
                <Field label="SEO description"><Textarea value={editing.seo_description ?? ""} maxLength={320} onChange={(event) => update("seo_description", event.target.value)} /></Field>
              </section>
              <div className="sticky bottom-0 flex justify-end gap-2 border-t bg-background py-3">
                <Button type="button" variant="outline" onClick={() => void closeEditor()} disabled={busy}>Cancel</Button>
                <Button type="button" variant="outline" disabled={busy} onClick={() => setPreview(editing as CaseStudyCard)}>Preview</Button>
                <Button type="submit" variant="outline" disabled={busy}>Save draft</Button>
                <Button type="button" disabled={busy} onClick={() => void submit("published")}>Publish</Button>
              </div>
            </form>
          )}
        </DialogContent>
      </Dialog>

      <Dialog open={Boolean(preview)} onOpenChange={(open) => { if (!open) setPreview(null); }}>
        <DialogContent className="max-h-[90vh] max-w-3xl overflow-y-auto">
          <DialogHeader><DialogTitle>{preview?.title}</DialogTitle><DialogDescription>Case study preview</DialogDescription></DialogHeader>
          {preview && <div className="space-y-5"><p className="text-sm text-muted-foreground">{preview.industry} · {preview.category}</p><p className="text-lg">{preview.short_description}</p>{preview.overview && <div className="recko-rich-content" dangerouslySetInnerHTML={{ __html: sanitizeHtml(preview.overview) }} />}{preview.results && <div><strong>Results:</strong> <span className="recko-rich-content" dangerouslySetInnerHTML={{ __html: sanitizeHtml(preview.results) }} /></div>}{preview.status !== "published" && <p className="rounded border p-3 text-sm">Draft preview — not public</p>}</div>}
        </DialogContent>
      </Dialog>
    </>
  );
}

function Field({ label, className = "", children }: { label: string; className?: string; children: ReactNode }) {
  return <div className={className}><Label className="mb-2 block">{label}</Label>{children}</div>;
}

function ImageField({ label, path, onUpload }: { label: string; path?: string; onUpload: (file: File) => void }) {
  return (
    <Field label={label}>
      <div className="flex min-h-24 items-center gap-3 rounded border p-3">
        {path ? <div className="truncate text-xs"><span className="block text-muted-foreground">Uploaded</span>{path}</div> : <span className="text-sm text-muted-foreground">No image selected</span>}
        <input aria-label={`Upload ${label}`} className="ml-auto max-w-52" type="file" accept="image/png,image/jpeg,image/webp" onChange={(event) => { const file = event.target.files?.[0]; if (file) onUpload(file); event.target.value = ""; }} />
      </div>
    </Field>
  );
}
