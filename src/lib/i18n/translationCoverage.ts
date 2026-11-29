// Share of a localized place page's stored text that is actually translated (not left in English).
// Used by the optional locale index gate (src/lib/seo/localeGate.ts) and the seo-structure-3 audit.
const EN = new Set("the and of to in is for with on at by from this that are be it as or an you your".split(" "));
const isEnglish = (s: string) => {
  const w = s.toLowerCase().match(/[a-zà-ÿäöüß']+/g) ?? [];
  if (w.length < 4) return false;
  return w.filter((x) => EN.has(x)).length / w.length >= 0.12;
};
const words = (s: string | null | undefined) => (s?.trim() ? s.trim().split(/\s+/).length : 0);

type Plan = { days?: { title?: string; stops?: { detail?: string }[]; note?: string }[] } | null | undefined;
export type CoverageInput = { tagline?: string | null; plan?: Plan };
export type TranslationFields = { tagline?: string | null; metaDescription?: string | null; days?: { title?: string; stops?: { name?: string; detail?: string }[] }[] };

/** Words of translated text / words of translatable text (tagline, day titles, stop details). 0–1. */
export function translationCoverage(en: CoverageInput, tr: TranslationFields): number {
  const pairs: [string | null | undefined, string | null | undefined][] = [[en.tagline, tr.tagline]];
  (en.plan?.days ?? []).forEach((d, i) => {
    const t = tr.days?.[i];
    pairs.push([d.title, t?.title]);
    (d.stops ?? []).forEach((s, j) => pairs.push([s.detail, t?.stops?.[j]?.detail]));
  });
  let total = 0, done = 0;
  for (const [e, t] of pairs) {
    const n = words(e);
    if (!n) continue;
    total += n;
    // Translated = present and not English (stored source quotes already in German/French count as translated).
    if (t && t.trim() && !isEnglish(t)) done += n;
  }
  return total ? Math.round((done / total) * 1000) / 1000 : 0;
}
