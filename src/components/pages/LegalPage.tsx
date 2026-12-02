import { PageFrame, PageHero } from "@/components/pages/PageFrame";
import { useSection } from "@/lib/content/content";

const str = (value: unknown) => (typeof value === "string" ? value : "");
const rows = <T,>(value: unknown): T[] => (Array.isArray(value) ? (value as T[]) : []);

/** Shared renderer for the Privacy Policy and Terms & Conditions pages — both are plain eyebrow/title/description + heading/text sections, fully editable in Admin > Pages & content > Legal pages. */
export function LegalPage({ sectionKey }: { sectionKey: "legal_privacy" | "legal_terms" }) {
  const { data } = useSection(sectionKey);
  const sections = rows<{ heading?: string; text?: string }>(data["sections"]).filter(
    (section) => str(section.heading).trim() || str(section.text).trim(),
  );

  return (
    <PageFrame>
      <PageHero eyebrow={str(data["eyebrow"])} title={str(data["title"])} description={str(data["description"])} />
      <section className="border-b border-border py-14 sm:py-20 md:py-28">
        <div className="mx-auto max-w-3xl space-y-10 px-5 md:px-10">
          {sections.map((section, index) => (
            <div key={`${index}-${section.heading}`}>
              <h2 className="font-display text-2xl font-semibold tracking-tight">{str(section.heading)}</h2>
              <p className="mt-4 text-base leading-relaxed text-muted-foreground">{str(section.text)}</p>
            </div>
          ))}
        </div>
      </section>
    </PageFrame>
  );
}
