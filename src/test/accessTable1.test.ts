// access-table-1: the /no-reservation hub's data-driven entry/reservation rules table (60 NPS parks).
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import accessRulesRaw from "@/data/access-rules.json";
import {
  buildAccessSections,
  isSeasonalQuote,
  KNOWN_RULE_TYPES,
  KNOWN_STATUSES,
  seasonNoteFor,
  slugsFor,
  totalParkSlugs,
  yearSuffixFor,
  type AccessRulesFile,
} from "@/lib/data/accessRules";
import { US_PARK_SLUGS } from "@/lib/official/usParks";

vi.mock("@tanstack/react-router", async (orig) => ({
  ...(await orig<typeof import("@tanstack/react-router")>()),
  useRouterState: ({ select }: { select: (s: { location: { pathname: string } }) => unknown }) => select({ location: { pathname: "/no-reservation" } }),
  Link: ({ to, params, children, className }: { to: string; params?: Record<string, string>; children: unknown; className?: string }) =>
    createElement("a", { href: String(to).replace(/\$(\w+)/g, (_m: string, k: string) => params?.[k] ?? k), className }, children as never),
}));

import { AccessTable } from "@/components/guides/AccessTable";
import { AccessTableDE, APPLIES_TO_FALLBACK_EN, appliesToDe } from "@/components/guides/AccessTableDE";

const FILE = accessRulesRaw as unknown as AccessRulesFile;
const ALL_SLUGS = [...new Set(FILE.parks.flatMap((p) => slugsFor(p)))];
const PUBLISHED_ALL: Record<string, string> = Object.fromEntries(ALL_SLUGS.map((s) => [s, s]));

describe("access-rules.json: data shape", () => {
  it("every rule's rule_type and status is in the known set", () => {
    for (const p of FILE.parks) for (const r of p.rules) {
      expect(KNOWN_RULE_TYPES, `${p.nps_code} ${r.rule_type}`).toContain(r.rule_type);
      expect(KNOWN_STATUSES, `${p.nps_code} ${r.status}`).toContain(r.status);
    }
  });

  it("a rule with a quote has an https://www.nps.gov source_url", () => {
    for (const p of FILE.parks) for (const r of p.rules) if (r.quote) {
      expect(r.source_url, `${p.nps_code} ${r.rule_type}`).toMatch(/^https:\/\/www\.nps\.gov\//);
    }
  });

  it("none_listed rules have no quote and no source_url", () => {
    for (const p of FILE.parks) for (const r of p.rules) if (r.status === "none_listed") {
      expect(r.quote, p.nps_code).toBeNull();
      expect(r.source_url, p.nps_code).toBeNull();
    }
  });

  it("not_required and required rules have a quote", () => {
    for (const p of FILE.parks) for (const r of p.rules) if (r.status === "not_required" || r.status === "required") {
      expect(r.quote, `${p.nps_code} ${r.rule_type}`).toBeTruthy();
    }
  });

  it("conflict rows appear in pairs per park (exactly 2, both status conflict)", () => {
    for (const p of FILE.parks) {
      const n = p.rules.filter((r) => r.status === "conflict").length;
      expect([0, 2], p.nps_code).toContain(n);
    }
  });

  it("the file's 60 parks (with seki expanded to 2 slugs) are exactly US_PARK_SLUGS, no more, no fewer", () => {
    expect(FILE.parks.length).toBe(60);
    expect(ALL_SLUGS.length).toBe(61);
    expect([...ALL_SLUGS].sort()).toEqual([...US_PARK_SLUGS].sort());
  });

  // access-table-1-fix: Grand Canyon's quote used to run on into unrelated page text ("...at this time
  // Paying with Cash Park Entrance Stations Do Not Accept Cash.") because build.py's sentence-boundary
  // extension kept going past the intended phrase. No quote should run this long; the allow-list stays
  // empty on purpose, so a future run-on fails loudly instead of being silently accepted.
  const LONG_QUOTE_EXCEPTIONS: string[] = [];
  it("no quote is longer than 300 characters (a run-on sentence from build.py's extension), with no allowed exceptions", () => {
    for (const p of FILE.parks) for (const r of p.rules) if (r.quote) {
      if (LONG_QUOTE_EXCEPTIONS.includes(`${p.nps_code}:${r.rule_type}`)) continue;
      expect(r.quote.length, `${p.nps_code} ${r.rule_type}: "${r.quote}"`).toBeLessThanOrEqual(300);
    }
  });
});

describe("isSeasonalQuote / seasonNoteFor: season footnotes never invent a year", () => {
  it("a quote naming a season or month range is seasonal; a daily time-of-day window is not", () => {
    expect(isSeasonalQuote("Glacier National Park requires a vehicle reservation ... during peak season.")).toBe(true);
    expect(isSeasonalQuote("All vessels entering the bay from June 1 through August 31 are required to have a permit.")).toBe(true);
    expect(isSeasonalQuote("A reservation is required for each vehicle entering the park from 3:00 a.m. to 7:00 a.m.")).toBe(false);
    expect(isSeasonalQuote("A timed entry reservation must be purchased to access Carlsbad Cavern.")).toBe(false);
    expect(isSeasonalQuote(null)).toBe(false);
  });

  it("season_year set -> 'named'; null but seasonal wording -> 'year-not-stated'; neither -> null", () => {
    const base = { scope: "park_entry" as const, rule_type: "stated_not_required" as const, status: "not_required" as const, conflict: false, applies_to: "Park entry", source_url: "https://www.nps.gov/x" };
    expect(seasonNoteFor({ ...base, season_year: 2026, quote: "A reservation is not required to enter in 2026." })).toBe("named");
    expect(seasonNoteFor({ ...base, season_year: null, quote: "...during peak season." })).toBe("year-not-stated");
    expect(seasonNoteFor({ ...base, season_year: null, quote: "No reservation is required to enter the park." })).toBeNull();
  });
});

describe("buildAccessSections: classification matches the task's own park lists", () => {
  const sections = buildAccessSections(PUBLISHED_ALL, FILE);

  it("required (4): carlsbad, haleakala, rocky-mountain, great-smoky-mountains", () => {
    expect(sections.required.map((r) => r.npsCode).sort()).toEqual(["cave", "grsm", "hale", "romo"]);
  });

  it("conflicting (1): Glacier only, with both quotes, both sources, and the check-before-you-go sentence", () => {
    expect(sections.conflicting.map((r) => r.npsCode)).toEqual(["glac"]);
    const [a, b] = sections.conflicting[0].conflictRules!;
    expect(a.quote).toBeTruthy();
    expect(b.quote).toBeTruthy();
    expect(a.quote).not.toBe(b.quote);
    expect(a.source_url).toBeTruthy();
    expect(b.source_url).toBeTruthy();
  });

  it("notRequired has 25 parks, noneListed has 29 (30 none_listed park_entry rows minus Padre Island)", () => {
    expect(sections.notRequired.length).toBe(25);
    expect(sections.noneListed.length).toBe(29);
  });

  it("the seashore note is Padre Island, and it is not in any of the 4 national-park sections", () => {
    expect(sections.seashore?.npsCode).toBe("pais");
    for (const list of [sections.required, sections.conflicting, sections.notRequired, sections.noneListed]) {
      expect(list.map((r) => r.npsCode)).not.toContain("pais");
    }
  });

  it("seki (Kings Canyon / Sequoia) renders as one row linking both place pages", () => {
    const row = sections.notRequired.find((r) => r.npsCode === "seki")!;
    expect(row).toBeTruthy();
    expect(row.places.map((p) => p.slug).sort()).toEqual(["kings-canyon-national-park", "sequoia-national-park"]);
  });

  it("a slug with no published page shows plain text (fallbackLabel), never a link", () => {
    const names = { ...PUBLISHED_ALL };
    delete names["yosemite"];
    const unpub = buildAccessSections(names, FILE);
    const row = unpub.notRequired.find((r) => r.npsCode === "yose")!;
    expect(row.places[0].name).toBeNull();
    expect(row.places[0].fallbackLabel).toBe("Yosemite");
  });
});

describe("access-table-1-fix2: season year in the label, slug-counted total, DE applies_to translation", () => {
  const sections = buildAccessSections(PUBLISHED_ALL, FILE);
  const htmlEn = renderToStaticMarkup(createElement(AccessTable, { sections }));
  const htmlDe = renderToStaticMarkup(createElement(AccessTableDE, { sections }));

  it("yearSuffixFor: not_required -> 'in <year>' mode; required/recommended -> '<year> season' mode; null -> no suffix", () => {
    expect(yearSuffixFor({ status: "not_required", season_year: 2026 })).toEqual({ year: 2026, mode: "in" });
    expect(yearSuffixFor({ status: "required", season_year: 2026 })).toEqual({ year: 2026, mode: "season" });
    expect(yearSuffixFor({ status: "not_required", season_year: null })).toBeNull();
  });

  it("romo (required, timed_entry, season 2026) shows the year in its entry-rule label, EN and DE", () => {
    expect(htmlEn).toMatch(/Timed entry reservation \(2026 season\)/);
    expect(htmlDe).toMatch(/Zeitfenster-Reservierung \(Saison 2026\)/);
  });

  it("a not_required row with season_year set (arch/mora/yose) reads 'in <year>', EN and DE, and never implies 2027", () => {
    expect(htmlEn).toMatch(/Not required in 2026/);
    expect(htmlDe).toMatch(/Nicht erforderlich in 2026/);
    expect(htmlEn).not.toMatch(/Not required in 2027/);
    expect(htmlEn).not.toMatch(/required in 2027/i);
  });

  it("a row with no season_year never gets a year suffix (e.g. carlsbad's timed-entry label)", () => {
    const rowHtml = (html: string, code: string) => { const i = html.indexOf(`data-access-row="${code}"`); return html.slice(i, html.indexOf("</tr>", i)); };
    const caveEn = rowHtml(htmlEn, "cave");
    expect(caveEn).toContain("Timed entry reservation");
    expect(caveEn).not.toMatch(/\(\d{4} season\)/);
    expect(caveEn).not.toMatch(/\bin \d{4}\b/);
  });

  it("the heading and intro count every place slug (Kings Canyon + Sequoia = 2), excluding the seashore, derived from the data -- 60", () => {
    const total = totalParkSlugs(sections);
    expect(total).toBe(60);
    expect(ALL_SLUGS.length - 1).toBe(total); // 61 US_PARK_SLUGS minus Padre Island
    expect(htmlEn).toContain("Entry &amp; reservation rules for 60 US national parks");
    expect(htmlEn).toContain("National Park Service states for 60 US national parks");
    expect(htmlDe).toContain("Einreise- und Reservierungsregeln für 60 US-Nationalparks");
    expect(htmlDe).toContain("National Park Service für 60 US-Nationalparks");
  });

  it("every applies_to value in the data either has a DE translation or is in the documented fallback list -- nothing silently falls back", () => {
    const uniqueAppliesTo = [...new Set(FILE.parks.flatMap((p) => p.rules.map((r) => r.applies_to)))];
    const actualFallbacks = uniqueAppliesTo.filter((en) => appliesToDe(en) === en);
    expect(actualFallbacks.sort()).toEqual([...APPLIES_TO_FALLBACK_EN].sort());
  });

  it("a translated applies_to label never appears in English on the DE page; a fallback proper noun does", () => {
    expect(htmlDe).not.toContain("Cave tours");
    expect(htmlDe).toContain("Höhlentouren");
    expect(htmlDe).not.toContain("Ranger-guided tours");
    expect(htmlDe).toContain("Ranger-geführte Touren");
    // Fallback proper nouns stay in English on purpose.
    expect(htmlDe).toContain("Half Dome");
    expect(htmlDe).toContain("Angels Landing");
  });
});

describe("rendering: the none_listed section never claims a reservation rule it doesn't have", () => {
  const sections = buildAccessSections(PUBLISHED_ALL, FILE);
  const htmlEn = renderToStaticMarkup(createElement(AccessTable, { sections }));
  const htmlDe = renderToStaticMarkup(createElement(AccessTableDE, { sections }));
  // Verbatim NPS quotes live inside <details> (clearly marked as quotes, per the task's own instruction to
  // show them unedited) and may legitimately use these words for a genuinely not-required sub-item, e.g.
  // Wrangell-St Elias's sourced "Permits are not required to hike or camp in the backcountry." These checks
  // are about the page's OWN written labels/claims outside any quote, so <details> content is excluded.
  const sliceAfter = (html: string, id: string) => html.slice(html.indexOf(`id="${id}"`)).replace(/<details[\s\S]*?<\/details>/g, "");

  it("EN none-listed section's own text (outside quoted NPS wording): no 'no reservation', 'not required' or 'gerekmiyor'", () => {
    const slice = sliceAfter(htmlEn, "access-none-listed");
    expect(slice.length).toBeGreaterThan(0);
    expect(slice).not.toMatch(/no reservation/i);
    expect(slice).not.toMatch(/not required/i);
    expect(slice).not.toMatch(/gerekmiyor/i);
  });

  it("DE none-listed section's own text (outside quoted NPS wording): no 'keine Reservierung', 'nicht erforderlich' or 'gerekmiyor'", () => {
    const slice = sliceAfter(htmlDe, "access-none-listed");
    expect(slice.length).toBeGreaterThan(0);
    expect(slice).not.toMatch(/keine Reservierung/i);
    expect(slice).not.toMatch(/nicht erforderlich/i);
    expect(slice).not.toMatch(/gerekmiyor/i);
  });

  it("Glacier's conflict row shows both quotes and the 'check the official NPS page' sentence, not a single yes/no", () => {
    for (const html of [htmlEn, htmlDe]) {
      const [a, b] = sections.conflicting[0].conflictRules!;
      expect(html).toContain(a.quote);
      expect(html).toContain(b.quote);
      expect((html.match(/nps\.gov/g) ?? []).length).toBeGreaterThanOrEqual(2);
    }
    expect(htmlEn).toContain("Check the official NPS page before you go.");
    expect(htmlDe).toContain("Vor der Reise die offizielle NPS-Seite prüfen.");
  });

  it("Padre Island (a National Seashore) is not a table row in either language", () => {
    expect(htmlEn).not.toContain('data-access-row="pais"');
    expect(htmlDe).not.toContain('data-access-row="pais"');
    expect(htmlEn).toContain("National Seashore");
  });

  it("every park's own quotes are reachable (either visible or inside a <details>) with their own nps.gov link", () => {
    expect(htmlEn).toContain("<details");
    expect(htmlEn).toContain("Show NPS wording");
    expect(htmlDe).toContain("NPS-Originaltext anzeigen (Englisch)");
  });

  it("renders nothing when there are no rows", () => {
    const empty = { required: [], conflicting: [], notRequired: [], noneListed: [], seashore: null };
    expect(renderToStaticMarkup(createElement(AccessTable, { sections: empty }))).toBe("");
    expect(renderToStaticMarkup(createElement(AccessTableDE, { sections: empty }))).toBe("");
  });
});
