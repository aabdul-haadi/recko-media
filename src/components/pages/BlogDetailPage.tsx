import { Link } from "@tanstack/react-router";
import { ArrowLeft, ArrowUpRight } from "lucide-react";
import { PageFrame } from "@/components/pages/PageFrame";
import { useBlogPosts, useBlogPost, type BlogPostCard } from "@/lib/blog-posts";
import { sanitizeHtml } from "@/lib/sanitize-html";
import "./case-studies.css";
import "@/components/ui/rich-content.css";

export function BlogDetailPage({ slug, initialData }: { slug: string; initialData?: BlogPostCard | null }) {
  const detail = useBlogPost(slug, initialData);
  const list = useBlogPosts();
  const item = detail.data;
  const related = (list.data?.pages.flat() ?? []).filter((post) => post.slug !== slug).slice(0, 3);

  if (detail.isLoading) return <PageFrame><div className="case-detail-loading">Loading post…</div></PageFrame>;
  if (!item) return <PageFrame><div className="case-detail-loading"><h1>Post unavailable</h1><Link to="/blog"><ArrowLeft /> Back to blog</Link></div></PageFrame>;

  return (
    <PageFrame>
      <article className="case-detail">
        <header className="case-detail-hero">
          <Link to="/blog" className="case-back"><ArrowLeft /> All posts</Link>
          <p className="recko-page-label">{item.author || "ReckoMEDIA"} / {item.category}</p>
          <h1>{item.title}</h1>
          {item.excerpt && <p className="case-detail-lede">{item.excerpt}</p>}
        </header>

        {item.coverUrl && (
          <div className="case-detail-cover">
            <img src={item.coverUrl} alt={item.title} width={1600} height={1000} loading="eager" fetchPriority="high" />
          </div>
        )}

        {item.body_html && (
          <section className="case-detail-section">
            <div className="recko-rich-content" dangerouslySetInnerHTML={{ __html: sanitizeHtml(item.body_html) }} />
          </section>
        )}

        {item.tags.length > 0 && (
          <section className="case-detail-services"><p className="recko-page-label">Tags</p><ul>{item.tags.map((tag) => <li key={tag}>{tag}</li>)}</ul></section>
        )}

        {related.length > 0 && (
          <section className="case-related">
            <p className="recko-page-label">More posts</p>
            <div>{related.map((post) => <Link key={post.id} to="/blog/$slug" params={{ slug: post.slug }}><span>{post.category}</span><strong>{post.title}</strong><ArrowUpRight /></Link>)}</div>
          </section>
        )}

        <section className="case-outro"><p className="recko-page-label">Next step</p><h2>Let's build something meaningful.</h2><Link to="/contact">Start a conversation <ArrowUpRight /></Link></section>
      </article>
    </PageFrame>
  );
}
