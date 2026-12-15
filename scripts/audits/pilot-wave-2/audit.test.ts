// pilot-wave-2: read-only audit over all 61 place slugs in src/data/access-rules.json, using the real
// production functions (pilotGateStatusFromFiles, pilotContentFlags, pilotSearchText-equivalent preview,
// pilotGeneratedFaqs) -- never a re-implementation -- so this audit can never silently drift from what the
// site actually does. Writes nothing except its own JSON dump next to this file when run; changes nothing
// in PLACE_TRUST_PILOT or any other production file.
//
// Self-skips on a bare `vitest run` (same convention as internal-links-1/extract.test.ts and
// pilot-wave-2-prep/audit.test.ts). Run it with:
//   RUN_PILOT_WAVE2=1 npx vitest run scripts/audits/pilot-wave-2/audit.test.ts
import { describe, it, expect } from "vitest";
import { writeFileSync } from "node:fs";
import { rowForSlug, slugsFor, type AccessRow } from "@/lib/data/accessRules";
import { loadAccessRulesFile } from "@/lib/data/accessRules.server";
import { loadAirportParkFile } from "@/lib/data/airportPark.server";
import { parkFactsFor } from "@/lib/data/parkFacts.server";
import { hasSourcedRvData, displayCampgroundName, entranceFeeDisplay } from "@/lib/data/parkFacts";
import { pilotGateStatusFromFiles, type PilotGateStatus } from "@/lib/data/pilotGate";
import { buildPilotFacts, pilotContentFlags, pilotFeeKind, pilotHasLodging, type PilotFeeKind } from "@/lib/data/pilotFacts";
import { type PilotSearchTextInput } from "@/lib/data/placePilot";
import { pilotGeneratedFaqs } from "@/lib/data/pilotFaqs";
import { tp, type Locale } from "@/lib/i18n";
import { fitText, TITLE_MAX, DESCRIPTION_MAX } from "@/lib/seo/routeSeo";

// Mirrors placePilot.ts's (private) title/description candidate builders exactly -- pilotSearchText()
// itself refuses any slug not already in PLACE_TRUST_PILOT, which this audit must preview BEFORE enabling.
// Never imported by production code.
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

// The 14 wave-2 candidates named by the task, in the given priority order.
const WAVE2_CANDIDATES = [
  "olympic", "joshua-tree", "bryce-canyon", "mount-rainier", "shenandoah",
  "haleakala-national-park", "death-valley-national-park", "canyonlands-national-park",
  "capitol-reef-national-park", "sequoia-national-park", "kings-canyon-national-park",
  "badlands-national-park", "big-bend-national-park", "crater-lake-national-park",
];

// Plain titlecase display names, used only for this preview (a real enable uses the stored dest.name).
const DISPLAY_NAME: Record<string, string> = {
  olympic: "Olympic", "joshua-tree": "Joshua Tree", "bryce-canyon": "Bryce Canyon",
  "mount-rainier": "Mount Rainier", shenandoah: "Shenandoah", "haleakala-national-park": "Haleakala",
  "death-valley-national-park": "Death Valley", "canyonlands-national-park": "Canyonlands",
  "capitol-reef-national-park": "Capitol Reef", "sequoia-national-park": "Sequoia",
  "kings-canyon-national-park": "Kings Canyon", "badlands-national-park": "Badlands",
  "big-bend-national-park": "Big Bend", "crater-lake-national-park": "Crater Lake",
};

type Row = {
  slug: string;
  nps_code: string;
  designation: string;
  airport: { status: "ok" | "excluded" | "needs_review" | "absent"; iata?: string; name?: string; source?: string; reason?: string };
  accessRow: { present: boolean; conflict: boolean; ruleType: string | null; status: string | null };
  parkFacts: { exists: boolean; hasFees: boolean; hasCampgrounds: boolean; hasLodging: boolean; hasRvLimit: boolean };
  gate: PilotGateStatus;
};

describe.skipIf(!process.env.RUN_PILOT_WAVE2)("pilot-wave-2 audit", () => {
  it("dumps the 61-slug gate audit, the 14-candidate title/description preview, and campground/fee display checks", () => {
    const accessFile = loadAccessRulesFile();
    const airportFile = loadAirportParkFile();

    const airportBySlug: Record<string, Row["airport"]> = {};
    for (const p of airportFile.parks) airportBySlug[p.slug] = { status: "ok", iata: p.airport.iata, name: p.airport.name, source: p.airport.source };
    for (const x of airportFile.excluded) airportBySlug[x.slug] = { status: "excluded", reason: x.reason };
    for (const x of airportFile.needs_review) airportBySlug[x.slug] = { status: "needs_review", reason: x.reason };

    const rows: Row[] = [];
    for (const park of accessFile.parks) {
      for (const slug of slugsFor(park)) {
        const accessRow: AccessRow | null = rowForSlug(slug, accessFile);
        const parkFactsRaw = parkFactsFor(slug);
        const gate = pilotGateStatusFromFiles(slug, airportFile, accessFile, parkFactsRaw);
        rows.push({
          slug,
          nps_code: park.nps_code,
          designation: park.designation,
          airport: airportBySlug[slug] ?? { status: "absent" },
          accessRow: {
            present: !!accessRow,
            conflict: !!accessRow?.conflictRules,
            ruleType: accessRow?.conflictRules ? "conflict" : (accessRow?.entryRule?.rule_type ?? null),
            status: accessRow?.conflictRules ? "conflict" : (accessRow?.entryRule?.status ?? (accessRow ? "none_listed" : null)),
          },
          parkFacts: {
            exists: !!parkFactsRaw,
            hasFees: !!parkFactsRaw?.fees && parkFactsRaw.fees.entries.length > 0,
            hasCampgrounds: !!parkFactsRaw && parkFactsRaw.campgrounds.length > 0,
            hasLodging: pilotHasLodging(parkFactsRaw),
            hasRvLimit: hasSourcedRvData(parkFactsRaw),
          },
          gate,
        });
      }
    }
    rows.sort((a, b) => a.slug.localeCompare(b.slug));

    expect(rows.length).toBe(61);
    const passing = rows.filter((r) => r.gate.passes).map((r) => r.slug).sort();
    const EXPECTED_PASSING = [
      "yellowstone", "yosemite", "zion", "grand-canyon", "glacier", "acadia", "rocky-mountain", "grand-teton",
      "arches-national-park", "great-smoky-mountains",
      ...WAVE2_CANDIDATES,
    ].sort();
    expect(passing).toEqual(EXPECTED_PASSING);

    const candidates = WAVE2_CANDIDATES.map((slug) => {
      const row = rows.find((r) => r.slug === slug)!;
      const facts = buildPilotFacts(slug, airportFile, accessFile);
      const parkFactsRaw = parkFactsFor(slug);
      const flags = pilotContentFlags(slug, "road", facts, parkFactsRaw);
      const parkName = DISPLAY_NAME[slug];
      const byLocale: Record<string, { title: string; description: string } | null> = {};
      for (const locale of ["en", "de", "fr"] as const) {
        const input: PilotSearchTextInput = {
          parkName, airportIata: facts.airport?.iata ?? null, airportName: facts.airport?.name ?? null,
          dayCount: null, ...flags,
        };
        byLocale[locale] = previewSearchText(input, locale);
      }
      const faqs = pilotGeneratedFaqs({
        parkName, npsUrl: "", accessRow: facts.accessRow, airport: facts.airport, parkFacts: parkFactsRaw,
        feeKind: pilotFeeKind(facts.accessRow, parkFactsRaw), locale: "en",
      });
      const campgroundDisplay = (parkFactsRaw?.campgrounds ?? []).map((c) => ({
        raw: c.name.value, display: displayCampgroundName(c.name.value),
      }));
      const feeDisplay = entranceFeeDisplay(parkFactsRaw?.fees);
      return { slug, row, flags, byLocale, faqQuestions: faqs.map((f) => f.question), campgroundDisplay, feeDisplay };
    });

    const out = { rows, passing, wave2Candidates: candidates };
    writeFileSync(new URL("./dump.json", import.meta.url), JSON.stringify(out, null, 1));
    console.log("===PILOT_WAVE2_DUMP_WRITTEN===");
  });
});
