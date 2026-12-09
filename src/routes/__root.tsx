import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import {
  Outlet,
  Link,
  createRootRouteWithContext,
  useRouter,
  HeadContent,
  Scripts,
  type ErrorComponentProps,
} from "@tanstack/react-router";
import { useEffect, type ReactNode } from "react";

import appCss from "../styles.css?url";
import { reportRuntimeError } from "../lib/runtime-error-reporting";
import { ContentProvider, fetchPublishedContent } from "../lib/content/content";
import { HeadFragments } from "../lib/head-scripts";
import { GtmRouteTracker } from "../lib/gtm-route-tracking";
import { TooltipProvider } from "@/components/ui/tooltip";
import { safeJsonLd, SITE_URL } from "../lib/content/seo";

function NotFoundComponent() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-4">
      <div className="max-w-md text-center">
        <h1 className="text-7xl font-bold text-foreground">404</h1>
        <h2 className="mt-4 text-xl font-semibold text-foreground">Page not found</h2>
        <p className="mt-2 text-sm text-muted-foreground">
          The page you're looking for doesn't exist or has been moved.
        </p>
        <div className="mt-6">
          <Link
            to="/"
            className="inline-flex items-center justify-center rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90"
          >
            Go home
          </Link>
        </div>
      </div>
    </div>
  );
}

function ErrorComponent({ error, reset }: ErrorComponentProps) {
  console.error(error);
  const router = useRouter();
  useEffect(() => {
    reportRuntimeError(error, { boundary: "tanstack_root_error_component" });
  }, [error]);

  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-4">
      <div className="max-w-md text-center">
        <h1 className="text-xl font-semibold tracking-tight text-foreground">
          This page didn't load
        </h1>
        <p className="mt-2 text-sm text-muted-foreground">
          Something went wrong on our end. You can try refreshing or head back home.
        </p>
        <div className="mt-6 flex flex-wrap justify-center gap-2">
          <button
            onClick={() => {
              router.invalidate();
              reset();
            }}
            className="inline-flex items-center justify-center rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90"
          >
            Try again
          </button>
          <a
            href="/"
            className="inline-flex items-center justify-center rounded-md border border-input bg-background px-4 py-2 text-sm font-medium text-foreground transition-colors hover:bg-accent"
          >
            Go home
          </a>
        </div>
      </div>
    </div>
  );
}

/**
 * Sitewide Organization/LocalBusiness JSON-LD, built from the same editable "footer" section
 * (Admin > Pages & content > Menu & footer) that renders the visible NAP in the footer — one
 * source of truth, so the structured data can never drift out of sync with what visitors see.
 */
function organizationJsonLd(footer: Record<string, unknown> | undefined) {
  const email = typeof footer?.["email"] === "string" ? footer["email"] : undefined;
  const phone = typeof footer?.["phone"] === "string" ? footer["phone"] : undefined;
  const address = typeof footer?.["address"] === "string" ? footer["address"] : undefined;
  const socials = Array.isArray(footer?.["socials"])
    ? (footer["socials"] as { href?: string }[]).map((s) => s.href).filter((href): href is string => Boolean(href))
    : [];
  return {
    "@context": "https://schema.org",
    "@type": "ProfessionalService",
    name: "Recko Media",
    url: SITE_URL,
    foundingDate: "2023",
    ...(email ? { email } : {}),
    ...(phone ? { telephone: phone } : {}),
    ...(address ? { address: { "@type": "PostalAddress", addressLocality: "Karachi", addressCountry: "PK", streetAddress: address } } : {}),
    // Serves Pakistan-based clients locally and takes on international clients too.
    areaServed: ["PK", "Worldwide"],
    openingHoursSpecification: {
      "@type": "OpeningHoursSpecification",
      dayOfWeek: ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"],
      opens: "11:00",
      closes: "19:00",
    },
    ...(socials.length ? { sameAs: socials } : {}),
  };
}

export const Route = createRootRouteWithContext<{ queryClient: QueryClient }>()({
  loader: () => fetchPublishedContent(),
  head: ({ loaderData }) => ({
    meta: [
      { charSet: "utf-8" },
      { name: "viewport", content: "width=device-width, initial-scale=1" },
      { name: "msvalidate.01", content: "E0472B5A2B13C10A30E4B7518D472880" },
      { title: "ReckoMEDIA" },
      { name: "description", content: "Growth systems that move revenue." },
      { property: "og:title", content: "ReckoMEDIA" },
      { property: "og:description", content: "Growth systems that move revenue." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
    links: [
      {
        rel: "stylesheet",
        href: appCss,
      },
      ...(import.meta.env["VITE_SUPABASE_URL"] ? [
        { rel: "preconnect", href: import.meta.env["VITE_SUPABASE_URL"] as string, crossOrigin: "anonymous" as const },
        { rel: "dns-prefetch", href: import.meta.env["VITE_SUPABASE_URL"] as string },
      ] : []),
      { rel: "preconnect", href: "https://fonts.googleapis.com" },
      { rel: "preconnect", href: "https://fonts.gstatic.com", crossOrigin: "anonymous" },
      {
        rel: "stylesheet",
        href: "https://fonts.googleapis.com/css2?family=Space+Grotesk:wght@400;500;600;700&family=Inter:wght@400;500;600;700&display=swap",
      },
      { rel: "icon", href: "/favicon.ico", sizes: "any" },
      { rel: "icon", href: "/favicon-32x32.png", type: "image/png", sizes: "32x32" },
      { rel: "icon", href: "/favicon-16x16.png", type: "image/png", sizes: "16x16" },
      { rel: "apple-touch-icon", href: "/apple-touch-icon.png", sizes: "180x180" },
    ],
    scripts: [
      {
        type: "application/ld+json",
        children: safeJsonLd(organizationJsonLd(loaderData?.sections["footer"]?.data)),
      },
    ],
  }),
  shellComponent: RootShell,
  component: RootComponent,
  notFoundComponent: NotFoundComponent,
  errorComponent: ErrorComponent,
});

function RootShell({ children }: { children: ReactNode }) {
  const content = Route.useLoaderData();
  const scripts = content.sections["site_scripts"]?.data as { head_html?: string; body_html?: string } | undefined;
  const headHtml = typeof scripts?.head_html === "string" ? scripts.head_html : "";
  const bodyHtml = typeof scripts?.body_html === "string" ? scripts.body_html : "";

  return (
    <html lang="en">
      <head>
        <HeadContent />
        {/* Admin-authored, trusted raw snippets (analytics/tag-manager) — see "Header & body scripts" in Admin > Pages & content. */}
        <HeadFragments html={headHtml} />
      </head>
      <body suppressHydrationWarning>
        {bodyHtml && <div dangerouslySetInnerHTML={{ __html: bodyHtml }} />}
        {children}
        <Scripts />
      </body>
    </html>
  );
}

function RootComponent() {
  const { queryClient } = Route.useRouteContext();
  const content = Route.useLoaderData();

  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider delayDuration={200} skipDelayDuration={150}>
        <GtmRouteTracker />
        {/* Required: nested routes render here. Removing <Outlet /> breaks all child routes. */}
        <ContentProvider value={content}>
          <Outlet />
        </ContentProvider>
      </TooltipProvider>
    </QueryClientProvider>
  );
}
