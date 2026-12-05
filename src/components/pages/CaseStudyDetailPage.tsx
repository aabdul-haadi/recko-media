import { Link } from "@tanstack/react-router";
import { ArrowLeft, ArrowUpRight } from "lucide-react";
import { PageFrame } from "@/components/pages/PageFrame";
import { useCaseStudies, useCaseStudy, type CaseStudyCard } from "@/lib/case-studies";
import { sanitizeHtml } from "@/lib/sanitize-html";
import "./case-studies.css";
import "@/components/ui/rich-content.css";

export function CaseStudyDetailPage({ slug, initialData }: { slug: string; initialData?: CaseStudyCard | null }) {
  const detail = useCaseStudy(slug, initialData);
  const list = useCaseStudies();
  const item = detail.data;
  const related = (list.data?.pages.flat() ?? []).filter((project) => project.slug !== slug).slice(0, 3);

  if (detail.isLoading) return <PageFrame><div className="case-detail-loading">Loading case study…</div></PageFrame>;
  if (!item) return <PageFrame><div className="case-detail-loading"><h1>Case study unavailable</h1><Link to="/case-studies"><ArrowLeft /> Back to case studies</Link></div></PageFrame>;

  const sections = [
    ["Challenge", item.challenge],
    ["Objectives", item.objectives],
    ["Strategy", item.strategy],
    ["Execution", item.execution],
  ].filter(([, text]) => Boolean(text));

  return (
    <PageFrame>
      <article className="case-detail">
        <header className="case-detail-hero">
          <Link to="/case-studies" className="case-back"><ArrowLeft /> All case studies</Link>
          <p className="recko-page-label">{item.industry} / {item.category}</p>
          <h1>{item.title}</h1>
          {item.short_description && <p className="case-detail-lede">{item.short_description}</p>}
          <dl>
            {item.client_name && <div><dt>Client</dt><dd>{item.client_name}</dd></div>}
            {item.industry && <div><dt>Industry</dt><dd>{item.industry}</dd></div>}
            {item.duration && <div><dt>Duration</dt><dd>{item.duration}</dd></div>}
            {item.completion_date && <div><dt>Completed</dt><dd>{new Date(`${item.completion_date}T00:00:00`).toLocaleDateString(undefined, { year: "numeric", month: "long" })}</dd></div>}
          </dl>
        </header>

        {(item.featuredUrl || item.coverUrl) && (
          <div className="case-detail-cover">
            <img src={item.featuredUrl || item.coverUrl} alt={`${item.title} project`} width={1600} height={1000} loading="eager" fetchPriority="high" decoding="async" />
          </div>
        )}

        {item.overview && <section className="case-detail-section"><p className="recko-page-label">Overview</p><div className="case-detail-lede recko-rich-content" dangerouslySetInnerHTML={{ __html: sanitizeHtml(item.overview) }} /></section>}

        {sections.length > 0 && (
          <section className="case-story-grid">
            {sections.map(([title, text]) => (
              <div key={title}><p className="recko-page-label">{title}</p><div className="recko-rich-content" dangerouslySetInnerHTML={{ __html: sanitizeHtml(text ?? "") }} /></div>
            ))}
          </section>
        )}

        {item.services.length > 0 && (
          <section className="case-detail-services"><p className="recko-page-label">Services delivered</p><ul>{item.services.map((service) => <li key={service}>{service}</li>)}</ul></section>
        )}

        {item.galleryUrls.length > 0 && <section className="case-gallery">{item.galleryUrls.map((url, index) => <img key={url} src={url} alt={`${item.title} gallery image ${index + 1}`} loading="lazy" decoding="async" />)}</section>}

        {item.results && <section className="case-detail-results"><p className="recko-page-label">Results</p><div className="case-results-copy recko-rich-content" dangerouslySetInnerHTML={{ __html: sanitizeHtml(item.results) }} /></section>}
        {item.metrics.length > 0 && <dl className="case-metrics">{item.metrics.map((metric, index) => <div key={`${metric.label}-${index}`}><dt>{metric.label}</dt><dd>{metric.value}</dd></div>)}</dl>}
        {item.testimonial && <blockquote className="case-testimonial"><div className="recko-rich-content" dangerouslySetInnerHTML={{ __html: sanitizeHtml(item.testimonial) }} />{item.testimonial_attribution && <cite>{item.testimonial_attribution}</cite>}</blockquote>}

        {related.length > 0 && (
          <section className="case-related">
            <p className="recko-page-label">Related work</p>
            <div>{related.map((project) => <Link key={project.id} to="/case-studies/$slug" params={{ slug: project.slug }}><span>{project.industry}</span><strong>{project.title}</strong><ArrowUpRight /></Link>)}</div>
          </section>
        )}

        <section className="case-outro"><p className="recko-page-label">Next project</p><h2>Let's build something meaningful.</h2><Link to="/contact">Start a conversation <ArrowUpRight /></Link></section>
      </article>
    </PageFrame>
  );
}
