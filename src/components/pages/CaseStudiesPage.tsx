import { useMemo, useState } from "react";
import { Link } from "@tanstack/react-router";
import { ArrowUpRight } from "lucide-react";
import { PageFrame, PageHero } from "@/components/pages/PageFrame";
import { useCaseStudies, useCaseStudyCategories, type CaseStudyCard } from "@/lib/case-studies";
import "./case-studies.css";

function Cover({ item, featured = false }: { item: CaseStudyCard; featured?: boolean }) {
  const image = featured ? item.featuredUrl || item.coverUrl : item.coverUrl;
  return image ? (
    <img
      src={image}
      alt={`${item.client_name || item.title} case study`}
      loading={featured ? "eager" : "lazy"}
      fetchPriority={featured ? "high" : "auto"}
      decoding="async"
      width={1600}
      height={1000}
    />
  ) : (
    <div className="case-cover-fallback" role="img" aria-label={`${item.title} preview`}>
      <span>{item.industry || "Case study"}</span>
    </div>
  );
}

export function CaseStudiesPage() {
  const list = useCaseStudies();
  const categories = useCaseStudyCategories();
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
          eyebrow="Case studies / ReckoMEDIA"
          title="Real work. Real results."
          description="Explore how we turn creative thinking, strategic execution, and technology into meaningful business outcomes."
        />

        {featured && (
          <section className="case-featured" aria-labelledby="featured-title">
            <div className="case-featured-media"><Cover item={featured} featured /></div>
            <div className="case-featured-copy">
              <p className="recko-page-label">Featured project / {featured.industry}</p>
              <h2 id="featured-title">{featured.title}</h2>
              <p>{featured.short_description}</p>
              {featured.results && <p className="case-result">{featured.results}</p>}
              <Link to="/case-studies/$slug" params={{ slug: featured.slug }} className="case-link">
                View case study <ArrowUpRight />
              </Link>
            </div>
          </section>
        )}

        <section className="case-grid-section" aria-labelledby="case-grid-title">
          <div className="case-grid-heading">
            <div>
              <p className="recko-page-label">The work</p>
              <h2 id="case-grid-title">Selected case studies</h2>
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
            <p className="case-empty">Loading case studies…</p>
          ) : list.error ? (
            <p className="case-empty" role="alert">Could not load case studies. Please try again.</p>
          ) : grid.length === 0 ? (
            <p className="case-empty">No published case studies match this category.</p>
          ) : (
            <div className="case-grid">
              {grid.map((item) => (
                <article className="case-card" key={item.id}>
                  <Link to="/case-studies/$slug" params={{ slug: item.slug }} className="case-card-media" aria-label={`View ${item.title}`}>
                    <Cover item={item} />
                  </Link>
                  <div className="case-card-body">
                    <p className="recko-page-label">{item.industry || "Selected work"} / {item.category}</p>
                    <h3>{item.title}</h3>
                    {item.short_description && <p>{item.short_description}</p>}
                    {item.services.length > 0 && (
                      <ul aria-label="Services delivered">
                        {item.services.slice(0, 3).map((service) => <li key={service}>{service}</li>)}
                      </ul>
                    )}
                    {item.results && <p className="case-result">{item.results}</p>}
                    <Link to="/case-studies/$slug" params={{ slug: item.slug }} className="case-link">
                      View case study <ArrowUpRight />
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
