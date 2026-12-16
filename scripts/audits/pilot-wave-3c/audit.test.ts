// pilot-wave-3c: read-only audit of the 3 newly-enabled parks (Denali, Everglades, Mesa Verde), using the
// real production functions (pilotSearchText, pilotGeneratedFaqs, pilotContentFlags, feesOneLine,
// entranceFeeDisplay, campgroundHeading, CampgroundFactsTable) now that all 3 are in PLACE_TRUST_PILOT.
// Also captures every word of every generated title/description/FAQ for Denali, so the report can quote
// the full text while checking for any clause implying private-vehicle access beyond the point most of
// the Denali Park Road is actually closed to non-commercial vehicles.
// Writes only its own JSON dump next to this file; changes nothing. Self-skips on a bare `vitest run`.
// Run it with:
//   RUN_PILOT_WAVE3C=1 npx vitest run scripts/audits/pilot-wave-3c/audit.test.ts
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, it, vi } from "vitest";
import { writeFileSync } from "node:fs";

let PATHNAME = "/";
vi.mock("@tanstack/react-router", async (orig) => ({
  ...(await orig<typeof import("@tanstack/react-router")>()),
  useRouterState: ({ select }: { select: (s: { location: { pathname: string } }) => unknown }) => select({ location: { pathname: PATHNAME } }),
}));

import { loadAccessRulesFile } from "@/lib/data/accessRules.server";
import { loadAirportParkFile } from "@/lib/data/airportPark.server";
import { parkFactsFor } from "@/lib/data/parkFacts.server";
import { campgroundHeading, displayCampgroundName, entranceFeeDisplay, feesOneLine } from "@/lib/data/parkFacts";
import { buildPilotFacts, pilotContentFlags } from "@/lib/data/pilotFacts";
import { pilotSearchText } from "@/lib/data/placePilot";
import { pilotGeneratedFaqs } from "@/lib/data/pilotFaqs";
import { CampgroundFactsTable } from "@/components/guides/ParkFacts";
import { OfficialInformation } from "@/components/destination/OfficialInformation";
import type { Locale } from "@/lib/i18n";

const PARKS: { slug: string; parkName: string; path: string }[] = [
  { slug: "denali-national-park", parkName: "Denali", path: "destinations/us/alaska/denali-national-park" },
  { slug: "everglades-national-park", parkName: "Everglades", path: "destinations/us/florida/everglades-national-park" },
  { slug: "mesa-verde-national-park", parkName: "Mesa Verde", path: "destinations/us/colorado/mesa-verde-national-park" },
];
const LOCALE_PREFIX: Record<Locale, string> = { en: "", de: "/de", fr: "/fr" };

// Phrases that would imply driving a private car deep into (or "through") the park -- checked against
// every generated title, description and FAQ answer for Denali. None of these are expected to appear;
// this is a read-only scan, not a fix -- any hit is reported in the audit output, never patched here.
const DRIVE_THROUGH_PATTERNS = [/drive (?:through|across|into) the park/i, /drive (?:the|your) (?:full|entire|whole)/i, /explore the park by car/i, /drive to (?:every|all)/i, /self[- ]drive the park/i];

describe.skipIf(!process.env.RUN_PILOT_WAVE3C)("pilot-wave-3c audit", () => {
  it("prints the real title/description for the 3 enabled parks, the Denali drive-through scan, and render checks", () => {
    const accessFile = loadAccessRulesFile();
    const airportFile = loadAirportParkFile();
    const out: Record<string, unknown> = {};
    const driveThroughHits: { slug: string; locale: string; field: string; text: string; pattern: string }[] = [];

    for (const p of PARKS) {
      const parkFactsRaw = parkFactsFor(p.slug);
      const facts = buildPilotFacts(p.slug, airportFile, accessFile);
      const flags = pilotContentFlags(p.slug, "road", facts, parkFactsRaw);
      const byLocale: Record<string, unknown> = {};
      for (const locale of ["en", "de", "fr"] as const) {
        PATHNAME = `${LOCALE_PREFIX[locale]}/${p.path}`;
        const t = pilotSearchText(p.slug, {
          parkName: p.parkName, airportIata: facts.airport?.iata ?? null, airportName: facts.airport?.name ?? null,
          dayCount: null, ...flags,
        }, locale);
        const faqs = pilotGeneratedFaqs({
          parkName: p.parkName, npsUrl: parkFactsRaw?.park.nps_url ?? "", accessRow: facts.accessRow, airport: facts.airport,
          parkFacts: parkFactsRaw, feeKind: flags.feeKind, locale,
        });
        byLocale[locale] = t ? { title: t.title, titleLen: t.title.length, description: t.description, descLen: t.description.length } : null;
        if (p.slug === "denali-national-park") {
          const fields: [string, string | undefined][] = [["title", t?.title], ["description", t?.description], ...faqs.map((f, i): [string, string] => [`faq[${i}].question`, f.question]), ...faqs.map((f, i): [string, string] => [`faq[${i}].answer`, f.answer])];
          for (const [field, text] of fields) {
            if (!text) continue;
            for (const pattern of DRIVE_THROUGH_PATTERNS) {
              if (pattern.test(text)) driveThroughHits.push({ slug: p.slug, locale, field, text, pattern: pattern.source });
            }
          }
        }
      }
      const view = parkFactsFor(p.slug, new Date("2026-12-16"));
      out[p.slug] = {
        flags, byLocale,
        campgroundSourceHeading: view ? campgroundHeading(view.campgrounds) : null,
        campgroundNames: view?.campgrounds.map((c) => displayCampgroundName(c.name.value)) ?? [],
      };
    }

    // Render samples (Denali, Mesa Verde) -- fee line, budget row, campground block, FAQ questions, en/de/fr.
    const samples: Record<string, unknown> = {};
    for (const p of PARKS.filter((x) => x.slug !== "everglades-national-park")) {
      const parkFactsRaw = parkFactsFor(p.slug);
      const facts = buildPilotFacts(p.slug, airportFile, accessFile);
      const flags = pilotContentFlags(p.slug, "road", facts, parkFactsRaw);
      const byLocale: Record<string, unknown> = {};
      for (const locale of ["en", "de", "fr"] as const) {
        PATHNAME = `${LOCALE_PREFIX[locale]}/${p.path}`;
        const t = pilotSearchText(p.slug, {
          parkName: p.parkName, airportIata: facts.airport?.iata ?? null, airportName: facts.airport?.name ?? null,
          dayCount: null, ...flags,
        }, locale);
        const view = parkFactsFor(p.slug, new Date("2026-12-16"));
        const feeLine = view ? feesOneLine(view) : null;
        const budgetRow = entranceFeeDisplay(view?.fees, locale);
        const html = renderToStaticMarkup(createElement(CampgroundFactsTable, { view, initial: 3 }));
        const headingMatch = /<th[^>]*>([^<]*)<\/th>/.exec(html);
        const faqs = pilotGeneratedFaqs({
          parkName: p.parkName, npsUrl: parkFactsRaw?.park.nps_url ?? "", accessRow: facts.accessRow, airport: facts.airport,
          parkFacts: parkFactsRaw, feeKind: flags.feeKind, locale,
        });
        byLocale[locale] = {
          title: t?.title, description: t?.description,
          feeLine: feeLine ? `${feeLine.text}${feeLine.annual ? ` (annual pass ${feeLine.annual})` : ""}` : null,
          budgetRow,
          campgroundHeading: view ? campgroundHeading(view.campgrounds) : null,
          campgroundHeadingTag: headingMatch?.[1] ?? null,
          campgroundNames: view?.campgrounds.map((c) => displayCampgroundName(c.name.value)) ?? [],
          faqQuestions: faqs.map((f) => f.question),
          feeFaqAnswer: faqs.at(-1)?.answer ?? null,
        };
      }
      samples[p.slug] = byLocale;
    }

    // Everglades: campground heading render check only (OfficialInformation's h3). Reset PATHNAME to
    // English -- it was left on the last locale iterated above (fr), and useLocale() reads it live.
    PATHNAME = "/destinations/us/florida/everglades-national-park";
    const evergladesView = parkFactsFor("everglades-national-park", new Date("2026-12-16"));
    const evergladesOfficial = renderToStaticMarkup(createElement(OfficialInformation, { placeName: "everglades-national-park", data: null, parkFacts: evergladesView }));
    const evergladesHeadingMatch = /<h3[^>]*>([^<]*)<\/h3>/g.exec(evergladesOfficial.slice(evergladesOfficial.indexOf('data-official="campgrounds"')));

    writeFileSync(new URL("./dump.json", import.meta.url), JSON.stringify({
      titles: out, driveThroughHits, samples,
      everglades: { campgroundHeadingH3: evergladesHeadingMatch?.[1] ?? null, containsRecreationGovClaim: /Recreation\.gov/i.test(evergladesOfficial) },
    }, null, 1));
    console.log("===PILOT_WAVE3C_DUMP_WRITTEN===");
  });
});
