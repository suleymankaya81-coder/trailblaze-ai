// Head (title, description, canonical, hreflang, robots) and JSON-LD for the country/region best-time pages.
// Built from the visible page data only (AreaBestTimeView); no FAQPage (the pages have no FAQs).
import { SITE_ORIGIN } from "@/config/site";
import { countryPath, regionPath } from "@/lib/routes/paths";
import { countryLabel } from "@/lib/data/countryDirectory";
import { monthName, fmtNumber, toF } from "@/lib/climate/placeClimate";
import type { AreaBestTimeView } from "@/lib/climate/areaBestTimeInput";
import { areaBestTimeFamily } from "./families";
import { breadcrumbJsonLd, type Crumb } from "./breadcrumbs";
import { ORGANIZATION_REF } from "./siteJsonLd";
import { BRAND, DESCRIPTION_MAX, TITLE_MAX, fitText } from "./routeSeo";

type L = "en" | "de" | "fr";
const HOME = { en: "Home", de: "Startseite", fr: "Accueil" };
const DEST = { en: "Destinations", de: "Reiseziele", fr: "Destinations" };
const CRUMB = { en: "Best time to visit", de: "Beste Reisezeit", fr: "Quand partir" };

const argMax = (xs: number[]) => xs.reduce((b, v, i) => (v > xs[b] ? i : b), 0);
const argMin = (xs: number[]) => xs.reduce((b, v, i) => (v < xs[b] ? i : b), 0);

export function areaBestTimeCrumbs(v: Pick<AreaBestTimeView, "country" | "region" | "name">, locale: L, regionLabel?: string): Crumb[] {
  const fam = areaBestTimeFamily({ country: v.country, region: v.region }, locale, true);
  const prefix = locale === "en" ? "" : `/${locale}`;
  return [
    { name: HOME[locale], path: locale === "en" ? "/" : `/${locale}` },
    { name: DEST[locale], path: `${prefix}/destinations` },
    { name: countryLabel(v.country, locale), path: countryPath(v.country, locale) },
    ...(v.region ? [{ name: regionLabel ?? v.name, path: regionPath(v.country, v.region, locale) }] : []),
    { name: CRUMB[locale], path: fam.path ?? "" },
  ];
}

export function areaBestTimeTitle(v: AreaBestTimeView, locale: L): string {
  const hi = v.months.map((m) => m.high);
  const warm = monthName(argMax(hi), locale);
  const n = v.name;
  const c = {
    en: [`${n} Best Time to Visit: Climate Averages, Warmest in ${warm}`, `${n} Best Time to Visit: Climate Averages${BRAND}`, `${n} Best Time to Visit: Climate Averages`, `${n}: Best Time to Visit, Climate Averages`, `${n}: Climate Averages`],
    de: [`${n}: Beste Reisezeit & Klimamittelwerte, wärmster Monat ${warm}`, `${n}: Beste Reisezeit & Klimamittelwerte${BRAND}`, `${n}: Beste Reisezeit & Klimamittelwerte`, `${n}: Beste Reisezeit, Klima`, `${n}: Klimamittelwerte`],
    fr: [`${n} : quand partir, moyennes climatiques (${warm} le plus chaud)`, `${n} : quand partir, moyennes climatiques${BRAND}`, `${n} : quand partir, moyennes climatiques`, `${n} : quand partir, climat`, `${n} : moyennes climatiques`],
  }[locale];
  return fitText(c, TITLE_MAX);
}

export function areaBestTimeDescription(v: AreaBestTimeView, locale: L): string {
  const hi = v.months.map((m) => m.high), pr = v.months.map((m) => m.precipMm);
  const w = argMax(hi), wet = argMax(pr), dry = argMin(pr);
  const t = (x: number) => `${fmtNumber(x, locale)} °C${v.us ? ` (${toF(x)} °F)` : ""}`;
  const M = (i: number) => monthName(i, locale);
  const c = {
    en: [`Climate averages for ${v.name}: warmest in ${M(w)} (median high ${t(hi[w])}), wettest in ${M(wet)} (${Math.round(pr[wet])} mm), driest in ${M(dry)}. Monthly NASA POWER table.`,
      `Climate averages for ${v.name}: warmest in ${M(w)} (median high ${t(hi[w])}), wettest in ${M(wet)}, driest in ${M(dry)}. Monthly table.`],
    de: [`Klimamittelwerte für ${v.name}: am wärmsten im ${M(w)} (mittlerer Höchstwert ${t(hi[w])}), am nassesten im ${M(wet)} (${Math.round(pr[wet])} mm), am trockensten im ${M(dry)}.`,
      `Klimamittelwerte für ${v.name}: am wärmsten im ${M(w)}, am nassesten im ${M(wet)}, am trockensten im ${M(dry)}. Monatstabelle.`],
    fr: [`Moyennes climatiques pour ${v.name} : le plus chaud en ${M(w)} (maximale médiane ${t(hi[w])}), le plus arrosé en ${M(wet)} (${Math.round(pr[wet])} mm), le plus sec en ${M(dry)}.`,
      `Moyennes climatiques pour ${v.name} : le plus chaud en ${M(w)}, le plus arrosé en ${M(wet)}, le plus sec en ${M(dry)}. Tableau mensuel.`],
  }[locale];
  return fitText(c, DESCRIPTION_MAX);
}

export function areaBestTimeHead(v: AreaBestTimeView, locale: L) {
  const fam = areaBestTimeFamily({ country: v.country, region: v.region }, locale);
  const url = `${SITE_ORIGIN}${fam.path}`;
  const title = areaBestTimeTitle(v, locale), description = areaBestTimeDescription(v, locale);
  // hreflang: every language version that exists, only while the family is indexable.
  const langs = (["en", "de", "fr"] as L[]).map((l) => [l, areaBestTimeFamily({ country: v.country, region: v.region }, l)] as const).filter(([, f]) => f.exists && f.indexable);
  const alternates = fam.indexable && langs.length > 1
    ? [...langs.map(([l, f]) => ({ rel: "alternate", hrefLang: l, href: `${SITE_ORIGIN}${f.path}` })), { rel: "alternate", hrefLang: "x-default", href: `${SITE_ORIGIN}${langs.find(([l]) => l === "en")?.[1].path ?? fam.path}` }]
    : [];
  const crumbs = areaBestTimeCrumbs(v, locale, v.region ? v.name : undefined);
  const jsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      { "@type": "Article", headline: v.text.h1, description, url, inLanguage: locale, publisher: ORGANIZATION_REF, author: ORGANIZATION_REF,
        about: { "@type": v.region ? "AdministrativeArea" : "Country", name: v.name }, isBasedOn: "https://power.larc.nasa.gov/" },
      breadcrumbJsonLd(crumbs),
    ],
  };
  return {
    meta: [
      { title }, { name: "description", content: description },
      ...(fam.robots ? [{ name: "robots", content: fam.robots }] : []),
      { property: "og:title", content: title }, { property: "og:description", content: description }, { property: "og:url", content: url },
      { property: "og:type", content: "article" }, { name: "twitter:card", content: "summary" },
    ],
    links: [{ rel: "canonical", href: url }, ...alternates],
    scripts: [{ type: "application/ld+json", children: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }],
  };
}
