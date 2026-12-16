import { SITE_ORIGIN } from "@/config/site";
import { localizePath } from "@/lib/i18n/locales";
import { hreflangLinks } from "@/lib/seo/hreflang";
import type { LegalLocale } from "./partners";

/** The four legal pages: English path (the German address comes from localizePath) and search texts. */
export const LEGAL_PAGES = {
  notice: {
    path: "/legal-notice",
    en: { title: "Legal Notice — WildParkRoutes", description: "Who operates WildParkRoutes, how to reach us, and the limits of our liability for content, external links, prices and official park information." },
    de: { title: "Rechtliche Hinweise – WildParkRoutes", description: "Wer WildParkRoutes betreibt, wie Sie uns erreichen und wofür wir bei Inhalten, externen Links, Preisen und offiziellen Parkinformationen haften." },
  },
  privacy: {
    path: "/privacy",
    en: { title: "Privacy Policy — WildParkRoutes", description: "How WildParkRoutes collects, uses, and protects your information — including analytics and click tracking on affiliate links." },
    de: { title: "Datenschutzerklärung – WildParkRoutes", description: "Welche Daten WildParkRoutes beim Besuch der Website erhebt, wofür wir sie nutzen, wer sie erhält und welche Rechte Sie haben." },
  },
  affiliate: {
    path: "/affiliate-disclosure",
    en: { title: "Affiliate Disclosure — WildParkRoutes", description: "How WildParkRoutes makes money: affiliate commissions on bookings and gear purchases, at no extra cost to you." },
    de: { title: "Affiliate-Hinweis – WildParkRoutes", description: "So finanziert sich WildParkRoutes: Provisionen für Buchungen und Käufe über Partnerlinks – ohne Mehrkosten für Sie." },
  },
  terms: {
    path: "/terms",
    en: { title: "Terms of Use — WildParkRoutes", description: "The terms that govern your use of WildParkRoutes's destination guides and outbound booking links." },
    de: { title: "Nutzungsbedingungen – WildParkRoutes", description: "Die Bedingungen für die Nutzung der Reiseführer von WildParkRoutes und der Links zu unseren Buchungspartnern." },
  },
} as const;

export type LegalPageKey = keyof typeof LEGAL_PAGES;
export const LEGAL_PAGE_KEYS = Object.keys(LEGAL_PAGES) as LegalPageKey[];

/** Address of a legal page in one language ("/de/rechtliche-hinweise" for the German notice). */
export const legalPath = (key: LegalPageKey, locale: LegalLocale) => localizePath(LEGAL_PAGES[key].path, locale);

/** Every legal address (both languages) with its language pair, for the sitemap. */
export function legalSitemapEntries() {
  return LEGAL_PAGE_KEYS.flatMap((key) =>
    (["en", "de"] as const).map((locale) => ({
      path: legalPath(key, locale),
      alternates: hreflangLinks(LEGAL_PAGES[key].path, ["en", "de"]).map((l) => ({ lang: l.hrefLang, href: l.href })),
    })),
  );
}

/** Head for one legal page: own title/description, self canonical and the reciprocal en/de pair. */
export function legalHead(key: LegalPageKey, locale: LegalLocale) {
  const page = LEGAL_PAGES[key];
  const { title, description } = page[locale];
  const url = `${SITE_ORIGIN}${legalPath(key, locale)}`;
  return {
    meta: [
      { title },
      { name: "description", content: description },
      { property: "og:url", content: url },
      { property: "og:title", content: title },
      { property: "og:description", content: description },
      { property: "og:type", content: "website" },
      { property: "og:locale", content: locale === "de" ? "de_DE" : "en_US" },
      { name: "twitter:card", content: "summary" },
    ],
    links: [{ rel: "canonical", href: url }, ...hreflangLinks(page.path, ["en", "de"])],
  };
}
