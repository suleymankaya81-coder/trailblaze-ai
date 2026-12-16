// park-facts-wave3c step 6: read-only preview of the 3 new parks (Denali, Everglades, Mesa Verde) --
// campground block render (Denali, Everglades), fee line + budget row (Denali: person-only fee; Mesa
// Verde: seasonal fee), and title/description preview for all 3. NO park is enabled by this task: the
// title/description preview mirrors placePilot.ts's (private) candidate builders exactly, the same way
// pilot-wave-2-prep/audit.test.ts previewed wave-2 candidates before they were enabled -- pilotSearchText()
// itself refuses any slug not already in PLACE_TRUST_PILOT, which these 3 correctly are NOT. This mirror
// is never imported by production code and changes nothing there.
// Writes only its own JSON dump next to this file. Self-skips on a bare `vitest run`. Run it with:
//   RUN_PARK_FACTS_WAVE3C=1 npx vitest run scripts/audits/park-facts-wave3c/audit.test.ts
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
import { campgroundHeading, displayCampgroundName, entranceFeeDisplay, feesOneLine, hasSourcedRvData } from "@/lib/data/parkFacts";
import { buildPilotFacts, pilotContentFlags, pilotFeeKind, type PilotFeeKind } from "@/lib/data/pilotFacts";
import { type PilotSearchTextInput } from "@/lib/data/placePilot";
import { pilotGeneratedFaqs } from "@/lib/data/pilotFaqs";
import { CampgroundFactsTable } from "@/components/guides/ParkFacts";
import { OfficialInformation } from "@/components/destination/OfficialInformation";
import { InsideThePark } from "@/components/destination/InsideThePark";
import { tp, type Locale } from "@/lib/i18n";
import { fitText, TITLE_MAX, DESCRIPTION_MAX } from "@/lib/seo/routeSeo";

// ---- mirrors placePilot.ts's (private) title/description candidate builders exactly -- see the file
// header above for why this must stay a preview-only mirror, never a production import. ----------------
const AND_WORD: Record<Locale, string> = { en: "and", de: "und", fr: "et" };
function localizedJoin(locale: Locale, parts: (string | null | undefined | false)[]): string {
  const clean = parts.filter((p): p is string => !!p);
  if (clean.length === 0) return "";
  if (clean.length === 1) return clean[0];
  return `${clean.slice(0, -1).join(", ")} ${AND_WORD[locale]} ${clean[clean.length - 1]}`;
}
function titleVehiclePhrase(locale: Locale, input: PilotSearchTextInput): string | null {
  if (input.hasRvRental) return `${tp(locale, "Car")} & ${tp(locale, "RV")}`;
  if (input.hasCarRental) return tp(locale, "Car");
  return null;
}
function bodyVehicleClause(locale: Locale, input: PilotSearchTextInput): string | null {
  if (input.hasRvRental) return tp(locale, "car and RV rental");
  if (input.hasCarRental) return tp(locale, "car rental");
  return null;
}
function feeWord(locale: Locale, feeKind: PilotFeeKind): string | null {
  if (feeKind === "entrance") return tp(locale, "entrance fees");
  if (feeKind === "parking_tag") return tp(locale, "parking tag fees");
  if (feeKind === "no_entrance_pass") return tp(locale, "no entrance fee");
  return null;
}
function titleCandidates(locale: Locale, input: PilotSearchTextInput, iata: string): string[] {
  const lead = tp(locale, `${input.parkName} Trip Planner`);
  const iataAirport = tp(locale, `${iata} Airport`);
  const mapWord = tp(locale, "Map");
  const vehicle = titleVehiclePhrase(locale, input);
  return [
    `${lead}: ${[iataAirport, vehicle, mapWord].filter(Boolean).join(", ")}`,
    `${input.parkName}: ${[iataAirport, vehicle, mapWord].filter(Boolean).join(", ")}`,
    `${input.parkName}: ${iataAirport} & ${mapWord}`,
  ];
}
function leadSentence(locale: Locale, airportName: string, iata: string, parkName: string): string {
  return tp(locale, `Nearest airport: ${airportName} (${iata}) for ${parkName}:`);
}
function routeClause(locale: Locale, dayCount: number | null): string {
  if (dayCount && dayCount > 1) return tp(locale, `${dayCount}-day core route map`);
  return tp(locale, "route map");
}
function bodyClauses(locale: Locale, input: PilotSearchTextInput, dayCount: number | null): string[] {
  return [
    routeClause(locale, dayCount),
    bodyVehicleClause(locale, input),
    input.hasCampgrounds ? tp(locale, "park campgrounds") : null,
    input.hasLodging ? tp(locale, "in-park lodges") : null,
    feeWord(locale, input.feeKind),
  ].filter((p): p is string => !!p);
}
function descriptionCandidates(locale: Locale, input: PilotSearchTextInput, iata: string, airportName: string): string[] {
  const lead = leadSentence(locale, airportName, iata, input.parkName);
  const shortLead = tp(locale, `Nearest airport ${iata} for ${input.parkName}:`);
  const fullBody = localizedJoin(locale, bodyClauses(locale, input, null));
  const minimalBody = localizedJoin(locale, [bodyVehicleClause(locale, input), feeWord(locale, input.feeKind)]);
  return [
    `${lead} ${localizedJoin(locale, bodyClauses(locale, input, input.dayCount))}.`,
    `${lead} ${fullBody}.`,
    `${shortLead} ${fullBody}.`,
    `${shortLead} ${minimalBody}.`,
  ];
}
function previewSearchText(input: PilotSearchTextInput, locale: Locale): { title: string; description: string } | null {
  if (!input.airportIata || !input.airportName) return null;
  return {
    title: fitText(titleCandidates(locale, input, input.airportIata), TITLE_MAX),
    description: fitText(descriptionCandidates(locale, input, input.airportIata, input.airportName), DESCRIPTION_MAX),
  };
}

const NEW_PARKS: { slug: string; parkName: string; path: string }[] = [
  { slug: "denali-national-park", parkName: "Denali", path: "destinations/us/alaska/denali-national-park" },
  { slug: "everglades-national-park", parkName: "Everglades", path: "destinations/us/florida/everglades-national-park" },
  { slug: "mesa-verde-national-park", parkName: "Mesa Verde", path: "destinations/us/colorado/mesa-verde-national-park" },
];
const LOCALE_PREFIX: Record<Locale, string> = { en: "", de: "/de", fr: "/fr" };

describe.skipIf(!process.env.RUN_PARK_FACTS_WAVE3C)("park-facts-wave3c audit", () => {
  it("previews title/description (all 3) and renders the campground block, fee line and budget row", () => {
    const accessFile = loadAccessRulesFile();
    const airportFile = loadAirportParkFile();
    const out: Record<string, unknown> = {};

    for (const p of NEW_PARKS) {
      const parkFactsRaw = parkFactsFor(p.slug);
      const facts = buildPilotFacts(p.slug, airportFile, accessFile);
      const flags = pilotContentFlags(p.slug, "road", facts, parkFactsRaw);
      const byLocale: Record<string, unknown> = {};
      for (const locale of ["en", "de", "fr"] as const) {
        PATHNAME = `${LOCALE_PREFIX[locale]}/${p.path}`;
        const input: PilotSearchTextInput = { parkName: p.parkName, airportIata: facts.airport?.iata ?? null, airportName: facts.airport?.name ?? null, dayCount: null, ...flags };
        const t = previewSearchText(input, locale);
        byLocale[locale] = t ? { title: t.title, titleLen: t.title.length, description: t.description, descLen: t.description.length } : null;
      }
      const view = parkFactsFor(p.slug, new Date("2026-12-15"));
      out[p.slug] = {
        flags,
        byLocale,
        hasSourcedRvData: hasSourcedRvData(view),
        campgroundSourceHeading: view ? campgroundHeading(view.campgrounds) : null,
        campgroundNames: view?.campgrounds.map((c) => displayCampgroundName(c.name.value)) ?? [],
      };
    }

    // Campground block render (Denali, Everglades) -- OfficialInformation's "Entrance fees & passes" +
    // "Campgrounds listed by the National Park Service" sections, and InsideThePark's compact summary.
    const campgroundRenders: Record<string, unknown> = {};
    for (const slug of ["denali-national-park", "everglades-national-park"]) {
      const view = parkFactsFor(slug, new Date("2026-12-15"));
      const officialInfo = renderToStaticMarkup(createElement(OfficialInformation, { placeName: slug, data: null, parkFacts: view }));
      const campgroundsBlock = /<div data-official="campgrounds"[\s\S]*$/.exec(officialInfo)?.[0] ?? null;
      const insideThePark = renderToStaticMarkup(createElement(InsideThePark, { view }));
      const table = renderToStaticMarkup(createElement(CampgroundFactsTable, { view }));
      campgroundRenders[slug] = {
        officialInformationCampgroundsBlock: campgroundsBlock,
        insideThePark,
        containsRecreationGovClaim: /Recreation\.gov/i.test(campgroundsBlock ?? "") || /Recreation\.gov/i.test(insideThePark),
        containsUndefinedOrNaN: /undefined|NaN/.test(table) || /undefined|NaN/.test(campgroundsBlock ?? "") || /undefined|NaN/.test(insideThePark),
      };
    }

    // Fee line + budget row (Denali: person-only fee; Mesa Verde: seasonal fee), en/de/fr.
    const feeRenders: Record<string, unknown> = {};
    for (const slug of ["denali-national-park", "mesa-verde-national-park"]) {
      const view = parkFactsFor(slug, new Date("2026-12-15"))!;
      const line = feesOneLine(view);
      const byLocale: Record<string, unknown> = {};
      for (const locale of ["en", "de", "fr"] as const) {
        byLocale[locale] = { budgetRow: entranceFeeDisplay(view.fees, locale) };
      }
      const faqs = pilotGeneratedFaqs({
        parkName: NEW_PARKS.find((x) => x.slug === slug)!.parkName, npsUrl: view.park.nps_url, accessRow: buildPilotFacts(slug, airportFile, accessFile).accessRow,
        airport: buildPilotFacts(slug, airportFile, accessFile).airport, parkFacts: view, feeKind: pilotFeeKind(buildPilotFacts(slug, airportFile, accessFile).accessRow, view), locale: "en",
      });
      feeRenders[slug] = {
        feeLine: line ? `${line.text}${line.annual ? ` (annual pass ${line.annual})` : ""}` : null,
        byLocale,
        feeFaqAnswer: faqs.at(-1)?.answer ?? null,
      };
    }

    writeFileSync(new URL("./dump.json", import.meta.url), JSON.stringify({ titles: out, campgroundRenders, feeRenders }, null, 1));
    console.log("===PARK_FACTS_WAVE3C_DUMP_WRITTEN===");
  });
});
