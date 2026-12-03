import sanitize from "sanitize-html";

/**
 * Sanitizes rich-text CMS content (case studies, blog posts) authored through RichTextEditor.
 * Deliberately separate from the admin-trusted, unsanitized raw HTML fields in schema.ts
 * ("Header & body scripts") — this path is for content that ends up on public pages.
 *
 * Uses a string/parser-based sanitizer (not DOM-based) so it works identically during SSR on
 * the Cloudflare Workers edge runtime, where no `window`/`document` global exists — a DOM-based
 * sanitizer like DOMPurify silently no-ops there (confirmed against the actual production build
 * output), which would have shipped unsanitized HTML to visitors.
 */
const ALLOWED_TAGS = ["h1", "h2", "h3", "h4", "h5", "h6", "p", "strong", "em", "u", "s", "ul", "ol", "li", "blockquote", "a", "img", "br"];
const ALLOWED_ATTR: sanitize.IOptions["allowedAttributes"] = {
  a: ["href", "rel", "target"],
  img: ["src", "alt"],
};

// Only `text-align`, only these four values — the editor's alignment toolbar is the one thing
// in this content that needs an inline style; nothing else is allowed through.
const TEXT_ALIGN_VALUES = [/^left$/, /^center$/, /^right$/, /^justify$/];
const ALLOWED_STYLES: sanitize.IOptions["allowedStyles"] = Object.fromEntries(
  ["h1", "h2", "h3", "h4", "h5", "h6", "p"].map((tag) => [tag, { "text-align": TEXT_ALIGN_VALUES }]),
);

export function sanitizeHtml(dirty: string): string {
  if (!dirty) return "";
  return sanitize(dirty, { allowedTags: ALLOWED_TAGS, allowedAttributes: ALLOWED_ATTR, allowedStyles: ALLOWED_STYLES });
}
