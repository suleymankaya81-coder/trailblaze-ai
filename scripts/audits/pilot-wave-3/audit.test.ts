// pilot-wave-3: read-only audit of all 11 wave-3 parks (now all enabled in PLACE_TRUST_PILOT -- see
// placePilot.ts), using the real production functions (pilotSearchText, pilotGeneratedFaqs,
// pilotContentFlags, feesOneLine, entranceFeeDisplay, CampgroundFactsTable).
// pilot-wave-3 update B: render samples are now Mammoth Cave, Wind Cave and Hot Springs -- the fee line,
// budget row and FAQ answer for all three, in en/de/fr, to verify fees.paid_extra (Mammoth Cave, Wind
// Cave) and the unchanged plain no_entrance_pass rendering (Hot Springs, no paid_extra) side by side.
// Writes only its own JSON dump next to this file; changes nothing. Self-skips on a bare `vitest run`.
// Run it with:
//   RUN_PILOT_WAVE3=1 npx vitest run scripts/audits/pilot-wave-3/audit.test.ts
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
import { displayCampgroundName, entranceFeeDisplay, feesOneLine } from "@/lib/data/parkFacts";
import { buildPilotFacts, pilotContentFlags } from "@/lib/data/pilotFacts";
import { pilotSearchText } from "@/lib/data/placePilot";
import { pilotGeneratedFaqs } from "@/lib/data/pilotFaqs";
import { CampgroundFactsTable } from "@/components/guides/ParkFacts";
import { tp, type Locale } from "@/lib/i18n";

const WAVE3: { slug: string; parkName: string; path: string }[] = [
  { slug: "black-canyon-of-the-gunnison", parkName: "Black Canyon of the Gunnison", path: "destinations/us/colorado/black-canyon-of-the-gunnison" },
  { slug: "congaree-national-park", parkName: "Congaree", path: "destinations/us/south-carolina/congaree-national-park" },
  { slug: "great-sand-dunes-national-park", parkName: "Great Sand Dunes", path: "destinations/us/colorado/great-sand-dunes-national-park" },
  { slug: "guadalupe-mountains-national-park", parkName: "Guadalupe Mountains", path: "destinations/us/texas/guadalupe-mountains-national-park" },
  { slug: "hot-springs-national-park", parkName: "Hot Springs", path: "destinations/us/arkansas/hot-springs-national-park" },
  { slug: "indiana-dunes-national-park", parkName: "Indiana Dunes", path: "destinations/us/indiana/indiana-dunes-national-park" },
  { slug: "lassen-volcanic-national-park", parkName: "Lassen Volcanic", path: "destinations/us/california/lassen-volcanic-national-park" },
  { slug: "mammoth-cave-national-park", parkName: "Mammoth Cave", path: "destinations/us/kentucky/mammoth-cave-national-park" },
  { slug: "pinnacles-national-park", parkName: "Pinnacles", path: "destinations/us/california/pinnacles-national-park" },
  { slug: "theodore-roosevelt-national-park", parkName: "Theodore Roosevelt", path: "destinations/us/north-dakota/theodore-roosevelt-national-park" },
  { slug: "wind-cave-national-park", parkName: "Wind Cave", path: "destinations/us/south-dakota/wind-cave-national-park" },
];

// pilot-wave-3 update B: Mammoth Cave and Wind Cave now carry fees.paid_extra; Hot Springs stays a plain
// no_entrance_pass park with no paid_extra -- the three together show both render paths side by side.
const RENDER_SAMPLE_SLUGS = ["mammoth-cave-national-park", "wind-cave-national-park", "hot-springs-national-park"];

const LOCALE_PREFIX: Record<Locale, string> = { en: "", de: "/de", fr: "/fr" };

describe.skipIf(!process.env.RUN_PILOT_WAVE3)("pilot-wave-3 audit", () => {
  it("prints the real title/description for all 11 enabled parks and render samples for 3 (Mammoth Cave, Wind Cave, Hot Springs)", () => {
    const accessFile = loadAccessRulesFile();
    const airportFile = loadAirportParkFile();
    const out: Record<string, unknown> = {};

    for (const p of WAVE3) {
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
        byLocale[locale] = t ? { title: t.title, titleLen: t.title.length, description: t.description, descLen: t.description.length } : null;
      }
      out[p.slug] = { flags, byLocale };
    }

    const samples: Record<string, unknown> = {};
    for (const slug of RENDER_SAMPLE_SLUGS) {
      const p = WAVE3.find((x) => x.slug === slug)!;
      const parkFactsRaw = parkFactsFor(slug);
      const facts = buildPilotFacts(slug, airportFile, accessFile);
      const flags = pilotContentFlags(slug, "road", facts, parkFactsRaw);
      const byLocale: Record<string, unknown> = {};
      for (const locale of ["en", "de", "fr"] as const) {
        PATHNAME = `${LOCALE_PREFIX[locale]}/${p.path}`;
        const t = pilotSearchText(slug, {
          parkName: p.parkName, airportIata: facts.airport?.iata ?? null, airportName: facts.airport?.name ?? null,
          dayCount: null, ...flags,
        }, locale);
        const feeLine = feesOneLine(parkFactsFor(slug, new Date("2026-12-16"))!);
        const budgetRow = entranceFeeDisplay(parkFactsRaw?.fees, locale);
        const view = parkFactsFor(slug, new Date("2026-12-16"));
        const html = renderToStaticMarkup(createElement(CampgroundFactsTable, { view, initial: 3 }));
        const headingMatch = /<th[^>]*>([^<]*)<\/th>/.exec(html);
        const names = [...html.matchAll(/data-campground="[^"]+"[\s\S]*?>([^<]+)<\/a>|data-campground="[^"]+"[\s\S]*?font-semibold">([^<]+)</g)].map((m) => m[1] ?? m[2]);
        const faqs = pilotGeneratedFaqs({
          parkName: p.parkName, npsUrl: parkFactsRaw?.park.nps_url ?? "", accessRow: facts.accessRow, airport: facts.airport,
          parkFacts: parkFactsRaw, feeKind: flags.feeKind, locale,
        });
        byLocale[locale] = {
          title: t?.title, description: t?.description,
          feeLine: feeLine ? `${feeLine.text}${feeLine.annual ? ` (annual pass ${feeLine.annual})` : ""}` : null,
          budgetRow,
          campgroundHeading: headingMatch?.[1] ?? null,
          campgroundNames: names,
          faqQuestions: faqs.map((f) => f.question),
          // pilot-wave-3 update B: the feeFaq "What does it cost to enter" answer verbatim, to verify
          // fees.paid_extra is quoted there too (Mammoth Cave, Wind Cave), not just in the budget row.
          // pilotGeneratedFaqs always appends the fee FAQ last (entry, airport, fee order).
          feeFaqAnswer: faqs.at(-1)?.answer ?? null,
        };
      }
      samples[slug] = byLocale;
    }

    writeFileSync(new URL("./dump.json", import.meta.url), JSON.stringify({ titles: out, samples }, null, 1));
    console.log("===PILOT_WAVE3_DUMP_WRITTEN===");
  });
});
