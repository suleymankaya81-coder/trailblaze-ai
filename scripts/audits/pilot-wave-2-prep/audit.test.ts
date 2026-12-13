// pilot-wave-2-prep: read-only audit over every place slug in src/data/access-rules.json, using the
// real production functions (pilotGateStatusFromFiles, pilotContentFlags, pilotSearchText,
// pilotGeneratedFaqs) -- never a re-implementation -- so this audit can never silently drift from what
// the site actually does. Writes nothing except its own JSON dump next to this file when run; changes
// nothing in PLACE_TRUST_PILOT or any other production file.
//
// Self-skips on a bare `vitest run` (same convention as internal-links-1/extract.test.ts): run it with
//   RUN_PILOT_WAVE2_PREP=1 npx vitest run scripts/audits/pilot-wave-2-prep/audit.test.ts
import { describe, it } from "vitest";
import { writeFileSync } from "node:fs";
import { rowForSlug, slugsFor, type AccessRow } from "@/lib/data/accessRules";
import { loadAccessRulesFile } from "@/lib/data/accessRules.server";
import { loadAirportParkFile } from "@/lib/data/airportPark.server";
import { parkFactsFor } from "@/lib/data/parkFacts.server";
import { hasSourcedRvData } from "@/lib/data/parkFacts";
import { pilotGateStatusFromFiles, type PilotGateStatus } from "@/lib/data/pilotGate";
import { buildPilotFacts, pilotContentFlags, pilotFeeKind, pilotHasLodging, type PilotFeeKind } from "@/lib/data/pilotFacts";
import { type PilotSearchTextInput } from "@/lib/data/placePilot";
import { pilotGeneratedFaqs } from "@/lib/data/pilotFaqs";
import { tp, type Locale } from "@/lib/i18n";
import { fitText, TITLE_MAX, DESCRIPTION_MAX } from "@/lib/seo/routeSeo";

// Mirrors placePilot.ts's (private) title/description candidate builders exactly, so this preview uses
// the real algorithm -- but pilotSearchText() itself refuses any slug not already in PLACE_TRUST_PILOT,
// which every wave-2 candidate correctly is NOT (this task must not add one). This mirror exists only so
// the report can show what pilotSearchText() *would* produce once a park is actually enabled; it is never
// imported by production code and changes nothing there.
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

// Priority-ordered wave-2 candidates, exactly as given by the task.
const WAVE2_CANDIDATES = [
  "olympic", "joshua-tree", "bryce-canyon", "mount-rainier", "shenandoah",
  "haleakala-national-park", "hawaii-volcanoes-national-park", "death-valley-national-park",
  "canyonlands-national-park", "capitol-reef-national-park", "sequoia-national-park",
  "kings-canyon-national-park", "mesa-verde-national-park", "badlands-national-park",
  "big-bend-national-park", "everglades-national-park", "denali-national-park",
  "carlsbad-caverns-national-park", "redwood-national-and-state-parks", "crater-lake-national-park",
];

// Display names used only for the generated title/description preview -- plain titlecase of the slug,
// since this audit does not read the destinations table; a real enable would use the stored dest.name.
const DISPLAY_NAME: Record<string, string> = {
  olympic: "Olympic", "joshua-tree": "Joshua Tree", "bryce-canyon": "Bryce Canyon",
  "mount-rainier": "Mount Rainier", shenandoah: "Shenandoah", "haleakala-national-park": "Haleakala",
  "hawaii-volcanoes-national-park": "Hawaii Volcanoes", "death-valley-national-park": "Death Valley",
  "canyonlands-national-park": "Canyonlands", "capitol-reef-national-park": "Capitol Reef",
  "sequoia-national-park": "Sequoia", "kings-canyon-national-park": "Kings Canyon",
  "mesa-verde-national-park": "Mesa Verde", "badlands-national-park": "Badlands",
  "big-bend-national-park": "Big Bend", "everglades-national-park": "Everglades",
  "denali-national-park": "Denali", "carlsbad-caverns-national-park": "Carlsbad Caverns",
  "redwood-national-and-state-parks": "Redwood", "crater-lake-national-park": "Crater Lake",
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

describe.skipIf(!process.env.RUN_PILOT_WAVE2_PREP)("pilot-wave-2-prep audit", () => {
  it("dumps the full 61-slug gate audit and the 20-candidate title/description preview", () => {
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
        const parkFactsRaw = parkFactsFor(slug); // null for every slug without a park-facts/<slug>.json file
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

    const passing = rows.filter((r) => r.gate.passes).map((r) => r.slug);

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
      return { slug, row, flags, byLocale, faqQuestions: faqs.map((f) => f.question) };
    });

    const out = { rows, passing, wave2Candidates: candidates };
    writeFileSync(new URL("./dump.json", import.meta.url), JSON.stringify(out, null, 1));
    console.log("===PILOT_WAVE2_PREP_DUMP_WRITTEN===");
  });
});
