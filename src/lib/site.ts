// One place for the site's name, pitch and search wording.
// The public URL lives in siteUrl() (src/lib/share.ts): set NEXT_PUBLIC_SITE_URL
// when a custom domain is added and every link, sitemap and preview follows.

import { CONTACT_EMAIL } from "@/lib/contact";
import { siteUrl } from "@/lib/share";
import { X_HANDLE } from "@/lib/social";

export const SITE = {
  name: "FridgeMap",
  tagline: "Free food, right around the corner",
  title: "FridgeMap: find and share free food near you in Lagos",
  description:
    "A free live map of free food in Lagos, Nigeria. Find free meals, community fridges and food banks near you and reserve a portion, or share leftover and surplus food with people nearby in seconds.",
  locale: "en_NG",
  city: "Lagos",
  country: "Nigeria",
  keywords: [
    "free food Lagos",
    "free food near me",
    "free meals Lagos",
    "community fridge Lagos",
    "food bank Lagos",
    "food donation Lagos",
    "donate leftover food",
    "share surplus food",
    "reduce food waste Nigeria",
    "food sharing app",
    "free food map",
    "Nigeria food sharing",
  ],
  themeColor: "#0F3934",
  backgroundColor: "#FFFDF2",
} as const;

/** Pages that search engines and AI assistants should know about, with a line on each. */
export const PUBLIC_PAGES = [
  { path: "/", title: "Home", summary: "What FridgeMap is, how it works and who it's for.", priority: 1, changeFrequency: "weekly" },
  { path: "/map", title: "Free food map", summary: "Live map of free food, community fridges and food banks near you. No account needed to browse.", priority: 0.9, changeFrequency: "always" },
  { path: "/about", title: "About", summary: "Why FridgeMap exists, where it works and how to get in touch.", priority: 0.6, changeFrequency: "monthly" },
  { path: "/safety", title: "Food safety", summary: "Simple rules for sharing and collecting food safely.", priority: 0.6, changeFrequency: "monthly" },
  { path: "/privacy", title: "Privacy", summary: "What data FridgeMap keeps and how to get it deleted.", priority: 0.3, changeFrequency: "yearly" },
  { path: "/terms", title: "Terms of use", summary: "The rules for using FridgeMap.", priority: 0.3, changeFrequency: "yearly" },
] as const;

/** Paths kept out of search: signed-in, admin and auth pages. */
export const PRIVATE_PATHS = ["/admin", "/me", "/signin", "/auth/", "/share", "/suggest-spot", "/design", "/api/"];

/** JSON-LD describing the organisation, the site and the web app, for every page. */
export function siteJsonLd() {
  const url = siteUrl();
  return {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "Organization",
        "@id": `${url}/#organization`,
        name: SITE.name,
        url,
        logo: `${url}/icons/icon-512.png`,
        email: CONTACT_EMAIL,
        areaServed: { "@type": "City", name: SITE.city, containedInPlace: { "@type": "Country", name: SITE.country } },
      },
      {
        "@type": "WebSite",
        "@id": `${url}/#website`,
        name: SITE.name,
        url,
        description: SITE.description,
        inLanguage: "en-NG",
        publisher: { "@id": `${url}/#organization` },
      },
      {
        "@type": "WebApplication",
        "@id": `${url}/#app`,
        name: SITE.name,
        url: `${url}/map`,
        applicationCategory: "LifestyleApplication",
        operatingSystem: "Any (web browser)",
        browserRequirements: "Requires a modern web browser",
        isAccessibleForFree: true,
        offers: { "@type": "Offer", price: "0", priceCurrency: "NGN" },
        description: SITE.description,
        areaServed: { "@type": "City", name: SITE.city },
        publisher: { "@id": `${url}/#organization` },
      },
    ],
  };
}

/**
 * Title, description, canonical link and share-card text for one page.
 * Pages must set their own Open Graph text, or links shared from them show the home page's.
 */
export function pageMetadata({ title, description, path }: { title: string; description: string; path: string }) {
  const full = `${title} · ${SITE.name}`;
  // Setting openGraph replaces the layout's, so point at the default share image again
  // (src/app/opengraph-image.tsx). Posts and spots draw their own, which take priority.
  const image = { url: "/opengraph-image", width: 1200, height: 630, alt: SITE.title };
  return {
    title,
    description,
    alternates: { canonical: path },
    openGraph: { type: "website" as const, siteName: SITE.name, locale: SITE.locale, title: full, description, url: path, images: [image] },
    twitter: { card: "summary_large_image" as const, creator: `@${X_HANDLE}`, title: full, description, images: [image] },
  };
}
