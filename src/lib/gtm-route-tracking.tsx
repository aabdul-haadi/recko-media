import { useEffect, useRef } from "react";
import { useRouterState } from "@tanstack/react-router";

declare global {
  interface Window {
    dataLayer?: unknown[];
  }
}

/**
 * The GTM container snippet (pasted by the admin into Header & body scripts, rendered once in
 * __root.tsx's <head> via HeadFragments) only runs on the very first full page load. This is a
 * client-side-routed app (TanStack Router) — navigating between pages never reloads the
 * document, so GTM never sees those route changes and Tag Assistant shows no events past the
 * first page. This component pushes a virtual pageview to window.dataLayer on every completed
 * navigation so a GTM trigger can fire page-view (and any page-gated click) tags on every page,
 * not just the first one. See the matching GTM-side trigger setup in the PR/task notes.
 */
export function GtmRouteTracker() {
  const href = useRouterState({ select: (s) => s.location.href });
  const previous = useRef<string | null>(null);

  useEffect(() => {
    if (previous.current === href) return; // guards StrictMode's double-invoked effects
    previous.current = href;
    window.dataLayer = window.dataLayer || [];
    window.dataLayer.push({
      event: "page_view",
      page_path: href,
      page_location: window.location.href,
      page_title: document.title,
    });
  }, [href]);

  return null;
}
