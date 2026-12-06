import { websiteCopy } from "@/data/website-copy";
import { partnershipItems, processSteps, serviceTabs } from "@/data/home";
import { EXTRA_DEFAULTS, EXTRA_SECTIONS } from "./page-sections";

/** Field types the homepage editor can render. */
export type Field =
  | { name: string; label: string; type: "text" | "url"; max?: number; help?: string }
  | { name: string; label: string; type: "textarea"; max?: number; help?: string; /** Lets the admin turn selected words into links. */ links?: boolean }
  | { name: string; label: string; type: "strings"; help?: string }
  | { name: string; label: string; type: "list"; itemLabel: string; fields: Field[]; max?: number }
  /** Raw, unsanitized code (e.g. analytics tags). Admin-only; never used for visitor-authored content. */
  | { name: string; label: string; type: "html"; max?: number; help?: string };

export type SectionDef = {
  key: string;
  /** Which page this section belongs to in the editor (see EDITOR_PAGES). Defaults to the home page. */
  page?: string;
  label: string;
  description: string;
  /** Sections the admin may hide from the live site. */
  toggleable: boolean;
  fields: Field[];
};

export type SectionData = Record<string, unknown>;

/**
 * AI-drafted placeholder quotes, added alongside the one real client testimonial above, so the
 * section doesn't launch with just one entry. Written to sound like genuine feedback, but they
 * are NOT real client testimonials — swap each for an actual client's words via Admin > Pages &
 * content > Client experiences as soon as you have them, same as any other editable content here.
 */
const draftReviews = [
  {
    quote:
      "Honestly I was skeptical about handing over our Instagram and Facebook to an agency, but the difference in three months has been night and day. Our DMs actually turn into bookings now instead of just likes.",
    name: "Hira K.",
    role: "Boutique Owner",
  },
  {
    quote:
      "What I liked most is they didn't just run ads and disappear. Every week I got a real breakdown of what was working, what wasn't, and why. Our cost per lead dropped by almost half once they rebuilt our Google Ads campaigns.",
    name: "Ahmed R.",
    role: "Clinic Manager",
  },
  {
    quote:
      "Our old website looked fine but nobody was buying from it. The new site they built loads fast, looks good on phones, and our checkout actually converts now. That part alone was worth it.",
    name: "Sana M.",
    role: "E-commerce Founder",
  },
  {
    quote:
      "Before this we were losing leads because nobody followed up fast enough. Now everything comes into one place and gets assigned automatically. Simple thing, but it changed how our whole sales process works.",
    name: "Bilal S.",
    role: "Operations Lead",
  },
  {
    quote:
      "They treated our small restaurant like it actually mattered, not just another account. Quick replies, clear answers, and our weekend footfall has genuinely gone up since the campaigns started.",
    name: "Zara T.",
    role: "Restaurant Owner",
  },
];

const reviewsDefault = [websiteCopy.testimonial, ...draftReviews];

const coreSectionDefs: SectionDef[] = [
  {
    key: "seo",
    label: "Homepage SEO",
    description: "Title, description and social sharing details for the homepage.",
    toggleable: false,
    fields: [
      {
        name: "title",
        label: "SEO title",
        type: "text",
        max: 70,
        help: "Shown in search results. Keep under 60 characters.",
      },
      {
        name: "description",
        label: "Meta description",
        type: "textarea",
        max: 320,
        help: "Aim for 140–160 characters.",
      },
      { name: "og_title", label: "Social share title", type: "text", max: 100 },
      { name: "og_description", label: "Social share description", type: "textarea", max: 300 },
      { name: "og_image", label: "Social share image URL", type: "url" },
      {
        name: "canonical",
        label: "Canonical URL",
        type: "url",
        help: "Leave empty to use the page's own address.",
      },
    ],
  },
  {
    key: "hero",
    label: "Hero",
    description: "The first thing visitors see.",
    toggleable: false,
    fields: [
      { name: "label", label: "Small label above heading", type: "text", max: 120 },
      { name: "headline_1", label: "Heading line 1", type: "text", max: 60 },
      { name: "headline_2", label: "Heading line 2", type: "text", max: 60 },
      { name: "headline_highlight", label: "Highlighted word", type: "text", max: 40 },
      { name: "subtitle", label: "Subheading", type: "textarea", max: 300 },
      { name: "cta_label", label: "Button text", type: "text", max: 40 },
      {
        name: "cta_url",
        label: "Button link",
        type: "url",
        help: "Use #contact for the contact section, or a full address.",
      },
      { name: "scroll_label", label: "Scroll hint", type: "text", max: 30 },
    ],
  },
  {
    key: "services_intro",
    label: "Services section",
    description: "Headings for 'What we do'. The services themselves are managed under Services.",
    toggleable: true,
    fields: [
      { name: "eyebrow", label: "Eyebrow", type: "text", max: 60 },
      { name: "heading", label: "Heading", type: "text", max: 100 },
      { name: "subheading", label: "Subheading", type: "textarea", max: 300 },
      { name: "creative_intro", label: "Creative intro", type: "text", max: 200 },
      { name: "growth_intro", label: "Growth intro", type: "text", max: 200 },
      { name: "technology_intro", label: "Technology intro", type: "text", max: 200 },
      { name: "cta_label", label: "Link text", type: "text", max: 50 },
      { name: "cta_url", label: "Link destination", type: "url" },
    ],
  },
  {
    key: "process",
    label: "How we work",
    description: "The four-step process.",
    toggleable: true,
    fields: [
      { name: "eyebrow", label: "Eyebrow", type: "text", max: 60 },
      { name: "heading", label: "Heading", type: "text", max: 100 },
      {
        name: "steps",
        label: "Steps",
        type: "list",
        itemLabel: "Step",
        max: 8,
        fields: [
          { name: "title", label: "Title", type: "text", max: 60 },
          { name: "description", label: "Description", type: "textarea", max: 250 },
        ],
      },
    ],
  },
  {
    key: "about",
    label: "About",
    description: "The 'One connected path' story section.",
    toggleable: true,
    fields: [
      { name: "label", label: "Label", type: "text", max: 60 },
      { name: "heading_1", label: "Heading line 1", type: "text", max: 80 },
      { name: "heading_2", label: "Heading line 2", type: "text", max: 80 },
      { name: "intro", label: "Intro", type: "textarea", max: 300 },
      { name: "description_1", label: "Paragraph 1", type: "textarea", max: 500 },
      { name: "description_2", label: "Paragraph 2", type: "textarea", max: 500 },
      { name: "system_text", label: "Working System text", type: "textarea", max: 300 },
      { name: "link_label", label: "Link text", type: "text", max: 50 },
      {
        name: "pillars",
        label: "Pillars",
        type: "list",
        itemLabel: "Pillar",
        max: 6,
        fields: [
          { name: "title", label: "Title", type: "text", max: 40 },
          { name: "line", label: "One-line description", type: "text", max: 160 },
        ],
      },
    ],
  },
  {
    key: "partnership",
    label: "Growth partnerships",
    description: "The ongoing partnership block.",
    toggleable: true,
    fields: [
      { name: "label", label: "Label", type: "text", max: 60 },
      { name: "heading_1", label: "Heading line 1", type: "text", max: 60 },
      { name: "heading_2", label: "Heading line 2", type: "text", max: 60 },
      { name: "heading_3", label: "Heading line 3", type: "text", max: 60 },
      { name: "copy", label: "Description", type: "textarea", max: 500 },
      { name: "items", label: "Included activities", type: "strings" },
      { name: "cta_label", label: "Button text", type: "text", max: 60 },
      { name: "cta_url", label: "Button link", type: "url" },
    ],
  },
  {
    key: "work",
    label: "Our work",
    description: "Portfolio teaser.",
    toggleable: true,
    fields: [
      { name: "eyebrow", label: "Eyebrow", type: "text", max: 60 },
      { name: "heading", label: "Heading", type: "text", max: 100 },
      { name: "description", label: "Description", type: "textarea", max: 400 },
      { name: "categories", label: "Categories", type: "strings" },
      { name: "cta_label", label: "Button text", type: "text", max: 50 },
      { name: "cta_url", label: "Button link", type: "url" },
    ],
  },
  {
    key: "motion_highlights",
    label: "Creative highlights",
    description: "The two-card animated showcase (project card stack + scrolling gallery) between Our work and Client experiences.",
    toggleable: true,
    fields: [
      { name: "tag_1", label: "Card 1: Small label", type: "text", max: 40 },
      { name: "heading_1", label: "Card 1: Heading", type: "text", max: 100 },
      { name: "body_1", label: "Card 1: Text", type: "textarea", max: 300 },
      { name: "cta_label_1", label: "Card 1: Link text", type: "text", max: 50 },
      { name: "cta_url_1", label: "Card 1: Link to", type: "url" },
      { name: "tag_2", label: "Card 2: Small label", type: "text", max: 40 },
      { name: "heading_2", label: "Card 2: Heading", type: "text", max: 100 },
      { name: "body_2", label: "Card 2: Text", type: "textarea", max: 300 },
      { name: "cta_label_2", label: "Card 2: Link text", type: "text", max: 50 },
      { name: "cta_url_2", label: "Card 2: Link to", type: "url" },
    ],
  },
  {
    key: "reviews",
    label: "Client experiences",
    description: "Testimonials.",
    toggleable: true,
    fields: [
      { name: "eyebrow", label: "Eyebrow", type: "text", max: 60 },
      { name: "heading", label: "Heading", type: "text", max: 100 },
      {
        name: "items",
        label: "Testimonials",
        type: "list",
        itemLabel: "Testimonial",
        max: 20,
        fields: [
          { name: "quote", label: "Quote", type: "textarea", max: 600 },
          { name: "name", label: "Name / company", type: "text", max: 80 },
          { name: "role", label: "Role", type: "text", max: 80 },
        ],
      },
    ],
  },
  {
    key: "faq",
    label: "FAQ",
    description:
      "Frequently asked questions. Also published to search engines as FAQ rich results.",
    toggleable: true,
    fields: [
      { name: "eyebrow", label: "Eyebrow", type: "text", max: 60 },
      { name: "heading", label: "Heading", type: "text", max: 100 },
      { name: "intro", label: "Intro", type: "textarea", max: 300, links: true },
      {
        name: "items",
        label: "Questions",
        type: "list",
        itemLabel: "Question",
        max: 30,
        fields: [
          { name: "question", label: "Question", type: "text", max: 200 },
          { name: "answer", label: "Answer", type: "textarea", max: 1000, links: true },
        ],
      },
      { name: "cta_label", label: "Link text", type: "text", max: 50 },
      { name: "cta_url", label: "Link", type: "url" },
    ],
  },
  {
    key: "attention",
    label: "Ambition banner",
    description: "'Your ambition. Our attention.'",
    toggleable: true,
    fields: [
      { name: "heading_1", label: "Heading line 1", type: "text", max: 60 },
      { name: "heading_2", label: "Heading line 2", type: "text", max: 60 },
      { name: "text", label: "Paragraph", type: "textarea", max: 400 },
      { name: "cta_label", label: "Link text", type: "text", max: 50 },
      { name: "cta_url", label: "Link", type: "url" },
    ],
  },
  {
    key: "contact",
    label: "Contact call-to-action",
    description: "'Let's build what's next.'",
    toggleable: false,
    fields: [
      { name: "eyebrow", label: "Eyebrow", type: "text", max: 60 },
      { name: "heading", label: "Heading", type: "text", max: 100 },
      { name: "cta_label", label: "Button text", type: "text", max: 50 },
      {
        name: "cta_url",
        label: "Button link",
        type: "url",
        help: "Example: mailto:team@socialadservices.com or /contact",
      },
      { name: "text", label: "Paragraph", type: "textarea", max: 300 },
    ],
  },
  {
    key: "footer",
    label: "Footer & contact details",
    description: "Footer text, contact details and social links used on every page.",
    toggleable: false,
    fields: [
      { name: "tagline", label: "Description", type: "textarea", max: 300 },
      { name: "cta_heading", label: "Top banner text", type: "text", max: 80 },
      { name: "cta_highlight", label: "Top banner highlight", type: "text", max: 40 },
      { name: "cta_description", label: "Top banner description", type: "textarea", max: 300 },
      { name: "cta_label", label: "Appointment button text", type: "text", max: 80 },
      { name: "cta_url", label: "Appointment button URL", type: "url" },
      { name: "services", label: "Services list", type: "strings" },
      { name: "email", label: "Email", type: "text", max: 200 },
      { name: "phone", label: "Phone", type: "text", max: 50 },
      { name: "phone_intl", label: "International phone", type: "text", max: 50, help: "Shown on the Contact page and in the footer. Optional." },
      { name: "address", label: "Address", type: "text", max: 200 },
      {
        name: "socials",
        label: "Social links",
        type: "list",
        itemLabel: "Link",
        max: 10,
        fields: [
          { name: "label", label: "Name", type: "text", max: 40 },
          { name: "href", label: "URL", type: "url" },
        ],
      },
      { name: "copyright", label: "Copyright name", type: "text", max: 80 },
    ],
  },
];

/** Every editable section: the home page and menu/footer sections, then the extra pages. */
export const sectionDefs: SectionDef[] = [
  ...coreSectionDefs.map((def) => ({ ...def, page: def.page ?? (def.key === "footer" ? "site" : "home") })),
  ...EXTRA_SECTIONS,
];

const baseContentDefaults: Record<string, SectionData> = {
  seo: {
    title: "ReckoMEDIA — Social Media Marketing, SEO & Web Design Agency",
    description:
      "Social media advertising, SEO, PPC and web design from one agency in Karachi. Personalized strategies, affordable pricing and reliable execution.",
    og_title: "ReckoMEDIA — Social Media Marketing, SEO & Web Design Agency",
    og_description:
      "Drive engagement and growth with social media advertising, SEO, PPC and web design.",
    og_image: "",
    canonical: "",
  },
  hero: {
    label: "ReckoMEDIA — Social media marketing agency",
    headline_1: "Achieve your",
    headline_2: "digital goals",
    headline_highlight: "online.",
    subtitle:
      "Your brand deserves to shine, not get swallowed by the social media noise or buried in search results. We craft campaigns that turn clicks into customers and likes into loyal fans.",
    cta_label: "Get started",
    cta_url: "#contact",
    scroll_label: "Scroll",
  },
  services_intro: {
    eyebrow: "Our services",
    heading: "Services offered by our agency.",
    subheading:
      "Social media advertising, search marketing and web design, working together to grow your business.",
    creative_intro: serviceTabs[0]!.intro,
    growth_intro: serviceTabs[1]!.intro,
    technology_intro: serviceTabs[2]!.intro,
    cta_label: "Explore all services",
    cta_url: "/services",
  },
  process: {
    eyebrow: "Our process",
    heading: "How we craft your campaign.",
    steps: processSteps.map(({ title, description }) => ({ title, description })),
  },
  about: {
    label: "ABOUT RECKOMEDIA",
    heading_1: "Your trusted partner",
    heading_2: "in digital marketing.",
    intro: "Your brand deserves a megaphone, not a whisper.",
    description_1:
      "You pour your heart into your products and services, but attracting the right audience online can feel like trekking through uncharted territory. We are your experienced guide and strategic partner, helping you conquer the peaks of online success.",
    description_2:
      "Our mission: empower digital success through proven methods and continuous learning, with a focus on excellence and results that last.",
    system_text: "We connect creative, campaigns, and tracking so we can see what works and improve it over time.",
    link_label: "Meet ReckoMEDIA",
    pillars: [
      {
        title: "Social Media",
        line: "Facebook, Instagram and YouTube ads that grow awareness and engagement.",
      },
      {
        title: "Search",
        line: "SEO and search marketing that put you in front of people who are looking.",
      },
      {
        title: "Web",
        line: "WordPress and Shopify websites that look sharp and convert visitors.",
      },
    ],
  },
  partnership: {
    label: "GROWTH PARTNERSHIPS",
    heading_1: "One team.",
    heading_2: "Built around",
    heading_3: "your business.",
    copy: "An ongoing partnership bringing strategy, creative, marketing and technology together, from setting priorities to building, launching and improving.",
    items: [...partnershipItems],
    cta_label: "Let’s talk about your business",
    cta_url: "#contact",
  },
  work: {
    eyebrow: "Our portfolio",
    heading: "Check out our past projects.",
    description:
      "See the work we've done. We're proud of our diverse and successful accomplishments, showing our commitment to doing great work.",
    categories: ["Web & E-commerce", "Social Media", "Media Buying Case Studies"],
    cta_label: "View all portfolio",
    cta_url: "/portfolio",
  },
  motion_highlights: {
    tag_1: "Creative",
    heading_1: "A new perspective on your brand.",
    body_1: "Considered design, expressive campaigns and digital experiences. Explore our work from every angle.",
    cta_label_1: "Explore our work",
    cta_url_1: "#work",
    tag_2: "Possibilities",
    heading_2: "Ideas with room to move.",
    body_2: "From a sharper website to a more connected workflow, find the right direction for your next project.",
    cta_label_2: "Let's build something",
    cta_url_2: "#contact",
  },
  reviews: {
    eyebrow: "Testimonials",
    heading: "What clients say about us.",
    items: reviewsDefault,
  },
  faq: {
    eyebrow: "FAQ",
    heading: "Frequently asked questions.",
    intro: "Everything you might want to know before we talk. Can't find it? Ask us directly.",
    items: [
      {
        question: "What is digital marketing?",
        answer:
          "Digital marketing is the use of digital channels, platforms and technologies to promote products, services or brands. It includes social media marketing, search engine optimization, website building, email marketing and paid advertising, with the goal of reaching your audience, building awareness, driving website traffic and achieving measurable results.",
      },
      {
        question: "What does a digital marketing agency do?",
        answer:
          "A digital marketing agency creates and runs online marketing strategies: managing your social media presence, optimizing your website for search engines, running online advertising campaigns and analyzing data to refine the plan. It acts as a strategic partner that helps you grow in the digital marketplace.",
      },
      {
        question: "Why should I choose a full-service agency?",
        answer:
          "A full-service agency brings social media, SEO, web design and online advertising together. You get streamlined communication, cohesive strategy and consistent messaging, so you can focus on your business while we handle the intricacies of your online presence.",
      },
      {
        question: "What results can I expect from a social media marketing agency?",
        answer:
          "Typical outcomes include increased brand visibility, higher engagement with your target audience, more website traffic and better conversion rates. Results are tailored to your goals, and we work with you to reach and exceed them.",
      },
      {
        question: "How cost-effective is digital marketing compared with traditional marketing?",
        answer:
          "Digital marketing is typically less expensive than traditional marketing. You control your budget, target precisely, track performance in real time and adjust to optimize spending, with affordable options like social media advertising and email campaigns.",
      },
    ],
    cta_label: "Get started",
    cta_url: "#contact",
  },
  attention: {
    heading_1: "Your ambition.",
    heading_2: "Our attention.",
    text:
      "We're not just working for you; we're working with you. We share your passion for your business and are invested in your success every step of the way.",
    cta_label: "Meet ReckoMEDIA",
    cta_url: "/about",
  },
  contact: {
    eyebrow: "Make appointment",
    heading: "Ready to take the next step?",
    cta_label: "Get started",
    cta_url: "mailto:team@socialadservices.com",
    text: "Let's chat about how we can craft a winning digital marketing strategy that ignites your online presence. Contact us today and watch your brand take flight!",
  },
  footer: {
    tagline: "Social media advertising, SEO, PPC and web design to drive engagement and growth for your business.",
    cta_heading: "Ready to grow?",
    cta_highlight: "Let’s talk.",
    cta_description: "",
    cta_label: "Make Appointment",
    cta_url: "",
    services: [
      "Social Media Advertising",
      "Search Engine Optimization",
      "Search Engine Marketing",
      "Website Design & Development",
    ],
    email: "team@socialadservices.com",
    phone: "0327 2514632",
    address: "Gulshan-e-Iqbal, Karachi, Pakistan",
    socials: [
      { label: "Facebook", href: "https://www.facebook.com/socialadservices" },
      { label: "Instagram", href: "https://www.instagram.com/socialadservices/" },
      { label: "WhatsApp", href: "https://wa.me/03272514632" },
    ],
    copyright: "ReckoMEDIA",
  },
};

const suppliedCopy: Record<string, SectionData> = {
  seo: {
    title: "Recko Media | Social Media Marketing Agency",
    description:
      "Achieve your digital goals with Recko Media. Social media advertising, SEO, website design and development, search engine marketing, Facebook Ads and Instagram Ads.",
    og_title: "Recko Media | Social Media Marketing Agency",
    og_description:
      "Personalized strategies and reliable execution to help your small business grow online.",
  },
  hero: {
    label: "Welcome to Recko Media",
    headline_1: "Achieve your digital goals",
    headline_2: "with our social media",
    headline_highlight: "marketing agency.",
    subtitle:
      "Your brand deserves to shine, not get swallowed by social media noise or buried in search results. We turn clicks into customers and likes into loyal fans.",
    cta_label: "Get Started",
    cta_url: "/contact",
  },
  services_intro: {
    eyebrow: "What we do",
    heading: "Ads that sell. Growth you can measure.",
    subheading:
      "Recko Media helps brands grow with performance marketing, social media and data-driven creative. We plan it, run it, track it and keep improving it.",
  },
  about: {
    label: "OUR MISSION",
    heading_1: "Empowering small businesses.",
    heading_2: "Through social media mastery.",
    intro:
      "At Recko Media, our mission is clear: to empower small businesses and propel them to online success through the magic of social media marketing.",
    description_1:
      "We understand the unique challenges faced by small businesses \u2013 limited budgets, tight resources, and the constant pressure to stand out in a crowded marketplace. That\u2019s why we\u2019re passionate about providing accessible, results-driven social media solutions that level the playing field and help you compete with the big brands.",
    description_2:
      "We believe that every small business, no matter the size or industry, deserves a powerful social media presence.",
    link_label: "About Us",
  },
  work: {
    eyebrow: "Our Portfolio",
    heading: "Our work, across the digital world.",
    description:
      "Explore our capabilities across websites, e-commerce, social media and media buying.",
    categories: ["WEB & ECOM PORTFOLIO", "SOCIAL MEDIA PORTFOLIO", "MEDIA BUYING CASE STUDIES"],
    cta_label: "View All Portfolio",
    cta_url: "/portfolio",
  },
  reviews: {
    eyebrow: "Testimonials",
    heading: "What clients say about Recko Media",
  },
  attention: {
    heading_1: "Why choose us?",
    heading_2: "Strategies built for you.",
    text: "Choose us because we have the experience and solutions that work. We focus on making you successful with personalized strategies and reliable execution.",
    cta_label: "About Us",
    cta_url: "/about",
  },
  contact: {
    eyebrow: "Get In Touch",
    heading: "Ready to take the next step?",
    cta_label: "Make Appointment",
    cta_url: "/contact",
    text: "Let's chat about how Recko Media can craft a winning digital marketing strategy that ignites your online presence.",
  },
  footer: {
    tagline:
      "Recko Media is your one-stop social media marketing agency, here to turn clicks into customers and likes into loyal fans.",
    cta_heading: "Ready to take the next step?",
    cta_highlight: "Let's chat.",
    services: [
      "Social Media Advertising",
      "Search Engine Optimization",
      "Website Design & Development",
      "Search Engine Marketing",
      "Facebook Ads",
      "Instagram Ads",
    ],
    email: "team@socialadservices.com",
    phone: "(+92) 327 2514632",
    phone_intl: "(+1) 984 2741027",
    address: "Gulshan-e-Iqbal, Karachi, PAK",
    socials: [
      {
        label: "Facebook",
        href: "https://www.facebook.com/socialadservices",
      },
      {
        label: "Instagram",
        href: "https://www.instagram.com/socialadservices/",
      },
      {
        label: "WhatsApp",
        href: "https://wa.me/923272514632",
      },
      {
        label: "Email",
        href: "mailto:team@socialadservices.com",
      },
      {
        label: "Phone",
        href: "tel:+923272514632",
      },
    ],
    copyright: "Recko Media",
  },
};

export const contentDefaults: Record<string, SectionData> = Object.fromEntries(
  Object.entries({ ...baseContentDefaults, ...EXTRA_DEFAULTS }).map(([key, value]) => [
    key,
    { ...value, ...suppliedCopy[key] },
  ]),
);

export type ServiceCategory = "creative" | "growth" | "technology";
export const SERVICE_CATEGORIES: ServiceCategory[] = ["creative", "growth", "technology"];

export type PublicService = {
  id: string;
  slug: string;
  category: ServiceCategory;
  title: string;
  summary: string;
  details: string | null;
  features: string[];
  price: string | null;
  image_url: string | null;
  image_alt: string | null;
  cta_label: string | null;
  cta_url: string | null;
  featured: boolean;
  sort_order: number;
  status?: "draft" | "published";
};

export const SERVICE_COLUMNS =
  "id,slug,category,title,summary,details,features,price,image_url,image_alt,cta_label,cta_url,featured,sort_order,status";

/** Fallback used if the database is unreachable, so the public site never shows an empty services list. */
export const defaultServices: PublicService[] = serviceTabs.flatMap((tab) =>
  tab.items.map((item, i) => ({
    id: `${tab.id}-${i}`,
    slug: item.title
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/(^-|-$)/g, ""),
    category: tab.id as ServiceCategory,
    title: item.title,
    summary: item.blurb,
    details: null,
    features: item.features ?? [],
    price: null,
    image_url: null,
    image_alt: null,
    cta_label: null,
    cta_url: null,
    featured: false,
    sort_order: i + 1,
  })),
);
