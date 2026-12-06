import { SiteLink } from "@/components/ui/SiteLink";
import { useSection } from "@/lib/content/content";
import { ArrowUpRight } from "lucide-react";
import { PageFrame, PageHero } from "@/components/pages/PageFrame";
import { PortfolioGallery } from "@/components/portfolio/PortfolioGallery";
export function PortfolioPage() {
  const { data: cta, enabled } = useSection("portfolio_cta");
  return (
    <PageFrame>
      <div className="portfolio-page">
        <PageHero
          eyebrow="Selected work / ReckoMEDIA"
          title="Different challenges. Distinctive work."
          description="Thoughtful websites. Memorable brands. Explore the details behind our work, one project at a time."
        />
        <section className="portfolio-section" aria-label="Portfolio gallery">
          <div className="portfolio-section-intro">
            <p className="recko-page-label">THE COLLECTION</p>
            <p>Built with purpose. Made to be explored.</p>
          </div>
          <PortfolioGallery />
        </section>
        {enabled && <section className="portfolio-outro">
          {cta["eyebrow"] && <p className="recko-page-label">{cta["eyebrow"]}</p>}
          <h2>{cta["heading"]}</h2>
          {cta["description"] && <p className="mx-auto max-w-xl text-muted-foreground">{cta["description"]}</p>}
          {cta["button_label"] && <SiteLink href={cta["button_url"]} fallback="/contact">
            {cta["button_label"]} <ArrowUpRight aria-hidden="true" />
          </SiteLink>}
        </section>}
      </div>
    </PageFrame>
  );
}
