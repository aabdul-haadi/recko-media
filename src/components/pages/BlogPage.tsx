import { useMemo, useState } from "react";
import { Link } from "@tanstack/react-router";
import { ArrowUpRight } from "lucide-react";
import { PageFrame, PageHero } from "@/components/pages/PageFrame";
import { useBlogPosts, useBlogCategories, type BlogPostCard } from "@/lib/blog-posts";
import "./case-studies.css";

function Cover({ item }: { item: BlogPostCard }) {
  return item.coverUrl ? (
    <img src={item.coverUrl} alt={item.title} loading="lazy" decoding="async" width={1600} height={1000} />
  ) : (
    <div className="case-cover-fallback" role="img" aria-label={`${item.title} preview`}>
      <span>{item.category || "Article"}</span>
    </div>
  );
}

export function BlogPage({ initialFirstPage }: { initialFirstPage?: BlogPostCard[] } = {}) {
  const list = useBlogPosts(false, "", "", initialFirstPage);
  const categories = useBlogCategories();
  const [category, setCategory] = useState("");
  const all = list.data?.pages.flat() ?? [];
  const filtered = useMemo(
    () => (category ? all.filter((item) => item.category === category) : all),
    [all, category],
  );
  const featured = all.find((item) => item.is_featured) ?? null;
  const grid = filtered.filter((item) => item.id !== featured?.id);

  return (
    <PageFrame>
      <div className="case-studies-page">
        <PageHero
          eyebrow="Blog / ReckoMEDIA"
          title="Ideas on growth, ads and creative."
          description="Practical notes from our team on performance marketing, web experiences and the systems behind sustainable growth."
        />

        {featured && (
          <section className="case-featured" aria-labelledby="featured-post-title">
            <div className="case-featured-media"><Cover item={featured} /></div>
            <div className="case-featured-copy">
              <p className="recko-page-label">Featured / {featured.category}</p>
              <h2 id="featured-post-title">{featured.title}</h2>
              <p>{featured.excerpt}</p>
              <Link to="/blog/$slug" params={{ slug: featured.slug }} className="case-link">
                Read the post <ArrowUpRight />
              </Link>
            </div>
          </section>
        )}

        <section className="case-grid-section" aria-labelledby="blog-grid-title">
          <div className="case-grid-heading">
            <div>
              <p className="recko-page-label">Latest</p>
              <h2 id="blog-grid-title">All posts</h2>
            </div>
            <label className="case-filter">
              <span>Filter</span>
              <select value={category} onChange={(event) => setCategory(event.target.value)}>
                <option value="">All categories</option>
                {categories.data?.map((value) => <option key={value}>{value}</option>)}
              </select>
            </label>
          </div>

          {list.isLoading ? (
            <p className="case-empty">Loading posts…</p>
          ) : list.error ? (
            <p className="case-empty" role="alert">Could not load posts. Please try again.</p>
          ) : grid.length === 0 ? (
            <p className="case-empty">No published posts match this category.</p>
          ) : (
            <div className="case-grid">
              {grid.map((item) => (
                <article className="case-card" key={item.id}>
                  <Link to="/blog/$slug" params={{ slug: item.slug }} className="case-card-media" aria-label={`Read ${item.title}`}>
                    <Cover item={item} />
                  </Link>
                  <div className="case-card-body">
                    <p className="recko-page-label">{item.author || "ReckoMEDIA"} / {item.category}</p>
                    <h3>{item.title}</h3>
                    {item.excerpt && <p>{item.excerpt}</p>}
                    <Link to="/blog/$slug" params={{ slug: item.slug }} className="case-link">
                      Read the post <ArrowUpRight />
                    </Link>
                  </div>
                </article>
              ))}
            </div>
          )}
        </section>

        <section className="case-outro">
          <p className="recko-page-label">Your next chapter</p>
          <h2>Have a challenge worth solving?</h2>
          <Link to="/contact">Start a conversation <ArrowUpRight /></Link>
        </section>
      </div>
    </PageFrame>
  );
}
