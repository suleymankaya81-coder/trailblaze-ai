// pilot-wave-2 step 6: server-side render check for 4 of the newly-enabled parks (Crater Lake, Big Bend,
// Shenandoah -- chosen for seasonal fees / campground-name suffixes -- plus the required Kings Canyon),
// in en/de/fr, using only real production functions (pilotSearchText, pilotGeneratedFaqs,
// entranceFeeDisplay, CampgroundFactsTable). Writes a JSON dump next to this file; changes nothing.
// Self-skips on a bare `vitest run`. Run it with:
//   RUN_PILOT_WAVE2_RENDER=1 npx vitest run scripts/audits/pilot-wave-2/render.test.ts
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { writeFileSync } from "node:fs";
import { describe, it, vi } from "vitest";

let PATHNAME = "/";
vi.mock("@tanstack/react-router", async (orig) => ({
  ...(await orig<typeof import("@tanstack/react-router")>()),
  useRouterState: ({ select }: { select: (s: { location: { pathname: string } }) => unknown }) => select({ location: { pathname: PATHNAME } }),
}));

import { loadAccessRulesFile } from "@/lib/data/accessRules.server";
import { loadAirportParkFile } from "@/lib/data/airportPark.server";
import { parkFactsFor } from "@/lib/data/parkFacts.server";
import { entranceFeeDisplay } from "@/lib/data/parkFacts";
import { buildPilotFacts, pilotContentFlags } from "@/lib/data/pilotFacts";
import { pilotSearchText } from "@/lib/data/placePilot";
import { pilotGeneratedFaqs } from "@/lib/data/pilotFaqs";
import { CampgroundFactsTable } from "@/components/guides/ParkFacts";
import { tp, type Locale } from "@/lib/i18n";

const PARKS: { slug: string; parkName: string; path: string }[] = [
  { slug: "crater-lake-national-park", parkName: "Crater Lake", path: "destinations/us/oregon/crater-lake-national-park" },
  { slug: "big-bend-national-park", parkName: "Big Bend", path: "destinations/us/texas/big-bend-national-park" },
  { slug: "shenandoah", parkName: "Shenandoah", path: "destinations/us/virginia/shenandoah" },
  { slug: "kings-canyon-national-park", parkName: "Kings Canyon", path: "destinations/us/california/kings-canyon-national-park" },
];

const LOCALE_PREFIX: Record<Locale, string> = { en: "", de: "/de", fr: "/fr" };

describe.skipIf(!process.env.RUN_PILOT_WAVE2_RENDER)("pilot-wave-2 render check", () => {
  it("renders title/description, fee line, campground heading/rows and FAQ block for 4 parks in en/de/fr", () => {
    const accessFile = loadAccessRulesFile();
    const airportFile = loadAirportParkFile();
    const out: Record<string, unknown> = {};

    for (const p of PARKS) {
      const parkFactsRaw = parkFactsFor(p.slug);
      const facts = buildPilotFacts(p.slug, airportFile, accessFile);
      const flags = pilotContentFlags(p.slug, "road", facts, parkFactsRaw);
      const feeDisplay = entranceFeeDisplay(parkFactsRaw?.fees);
      const byLocale: Record<string, unknown> = {};
      for (const locale of ["en", "de", "fr"] as const) {
        PATHNAME = `${LOCALE_PREFIX[locale]}/${p.path}`;
        const searchText = pilotSearchText(p.slug, {
          parkName: p.parkName, airportIata: facts.airport?.iata ?? null, airportName: facts.airport?.name ?? null,
          dayCount: null, ...flags,
        }, locale);
        const feeLine = feeDisplay ? `${tp(locale, "Park entrance")}: ${feeDisplay.value}` : null;
        const view = parkFactsFor(p.slug, new Date("2026-12-15"));
        const html = renderToStaticMarkup(createElement(CampgroundFactsTable, { view, initial: 3 }));
        const headingMatch = /<th[^>]*>([^<]*)<\/th>/.exec(html);
        const nameMatches = [...html.matchAll(/data-campground="[^"]+"[\s\S]*?>([^<]+)<\/a>|data-campground="[^"]+"[\s\S]*?font-semibold">([^<]+)</g)]
          .map((m) => m[1] ?? m[2]);
        const faqs = pilotGeneratedFaqs({
          parkName: p.parkName, npsUrl: parkFactsRaw?.park.nps_url ?? "", accessRow: facts.accessRow, airport: facts.airport,
          parkFacts: parkFactsRaw, feeKind: flags.feeKind, locale,
        });
        byLocale[locale] = {
          title: searchText?.title, description: searchText?.description,
          feeLine,
          campgroundHeading: headingMatch?.[1] ?? null,
          campgroundNames: nameMatches,
          faq: faqs.map((f) => ({ q: f.question, a: f.answer })),
        };
      }
      out[p.slug] = byLocale;
    }

    writeFileSync(new URL("./render-dump.json", import.meta.url), JSON.stringify(out, null, 1));
    console.log("===PILOT_WAVE2_RENDER_DUMP_WRITTEN===");
  });
});
