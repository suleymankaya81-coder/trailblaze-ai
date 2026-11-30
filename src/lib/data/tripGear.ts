// Trip-essentials picks by page topic, place activities, climate and access (traveler-1 C1/C2).
// Every product is tagged once; picks are deterministic (equal scores rotate by a hash of place + topic + product);
// 3–5 cards are shown and never padded with products that do not fit the trip.
import type { PlaceClimate } from "@/lib/climate/placeClimate";
import type { AccessKind } from "./placeChrome";
import { bandReason, gearBands, type GearBand } from "./climateGear";
import { climateEssentialsCatalog, tripEssentialsCatalog } from "./tripEssentials.catalog";
import { cyclingAccessories } from "./moreGear";
import { wildguarderProducts, type WildguarderProduct } from "./gearCategories";
import type { GearProduct } from "./rockbrosGear";

type L = "en" | "de" | "fr";
export type GearActivity = "hiking" | "camping" | "kayaking" | "winter" | "beach" | "photography" | "wildlife" | "road trip";
export type GearClimate = "warm" | "wet" | "cold" | "mild";
export type GearTag = { activities: GearActivity[]; climate: GearClimate[]; access: AccessKind[]; generic: boolean };
const ALL: AccessKind[] = ["road", "ferry", "fly-in"];
const ANY: GearClimate[] = ["warm", "wet", "cold", "mild"];

/** One tag set per product (ROCKBROS ids; WILDGUARDER binoculars as "wg:<id>"). */
export const GEAR_TAGS: Record<string, GearTag> = {
  "45045768945716": { activities: ["hiking", "road trip"], climate: ["warm", "mild"], access: ALL, generic: true }, // 2 L hydration pack
  "47768652808244": { activities: ["hiking", "beach"], climate: ["warm"], access: ALL, generic: false }, // cooling neck gaiter
  "47234906095668": { activities: ["winter", "hiking"], climate: ["cold"], access: ALL, generic: false }, // thermal neck gaiter
  "47327361368116": { activities: ["winter", "hiking", "camping"], climate: ["cold"], access: ALL, generic: false }, // thermal base layer
  "45703028342836": { activities: ["hiking"], climate: ["warm", "mild", "cold"], access: ["road", "fly-in"], generic: false }, // trekking pole
  "47533902757940": { activities: ["hiking", "road trip", "photography"], climate: ANY, access: ALL, generic: true }, // 30–35 L daypack
  "47136319209524": { activities: ["beach", "kayaking"], climate: ["warm"], access: ["road", "ferry"], generic: false }, // 10 L beach bag
  "47533912752180": { activities: ["camping"], climate: ["warm", "mild"], access: ["road"], generic: false }, // camping chair
  "46920453226548": { activities: ["road trip", "photography"], climate: ANY, access: ["road", "ferry"], generic: true }, // sling bag
  "44641382826036": { activities: ["kayaking", "beach", "camping"], climate: ["wet", "warm", "mild"], access: ALL, generic: false }, // 2 L dry bag
  "47674357645364": { activities: ["road trip"], climate: ANY, access: ALL, generic: true }, // card holder
  "45034451435572": { activities: ["hiking", "beach"], climate: ["warm"], access: ALL, generic: false }, // UPF50+ sun cap
  "47136178143284": { activities: ["hiking", "camping"], climate: ["wet", "cold", "mild"], access: ALL, generic: false }, // rain jacket
  "48070212386868": { activities: ["camping"], climate: ["warm", "mild"], access: ["road"], generic: false }, // 2-person tent
  "47533901348916": { activities: ["camping"], climate: ANY, access: ["road", "fly-in"], generic: false }, // sleeping pad
  "47533904101428": { activities: ["camping"], climate: ANY, access: ["road", "fly-in"], generic: false }, // camp stove
  "48140042829876": { activities: ["camping", "winter"], climate: ["cold", "mild"], access: ["road", "fly-in"], generic: false }, // down sleeping bag
  "48300691324980": { activities: ["winter"], climate: ["cold"], access: ALL, generic: false }, // fleece-lined gloves
  // Cycling sunglasses: cycling pages only (not a generic trip pick any more).
  "44671785271348": { activities: [], climate: ["warm"], access: ["road"], generic: false },
  // Night-vision binoculars: only where the page is about wildlife or photography.
  ...Object.fromEntries(wildguarderProducts.map((w) => [`wg:${w.id}`, { activities: ["wildlife", "photography"] as GearActivity[], climate: ANY, access: ["road", "fly-in"] as AccessKind[], generic: false }])),
};

export type GearTopic = "place" | "best_time" | "things_to_do" | "itinerary" | "glamping" | "rv_camping" | "access" | "road_trip";
export const TOPIC_ACTIVITIES: Record<GearTopic, GearActivity[]> = {
  place: [], best_time: ["photography", "wildlife"], things_to_do: [], itinerary: ["hiking", "road trip"],
  glamping: ["camping", "photography"], rv_camping: ["camping", "road trip"], access: ["road trip"], road_trip: ["road trip", "hiking", "photography"],
};

const ACTIVITY_WORDS: [GearActivity, RegExp][] = [
  ["hiking", /\b(hik(e|es|ing)|trail|trek|summit|walk|ridge|canyon)\b/],
  ["camping", /\b(camp(ing|ground|site)?s?|backcountry|tent)\b/],
  ["kayaking", /\b(kayak|canoe|paddl|raft)/],
  ["winter", /\b(ski|skiing|snow|snowshoe|winter|ice)\b/],
  ["beach", /\b(beach|coast|coastal|island|shore|bay|surf)\b/],
  ["photography", /\b(viewpoint|overlook|sunrise|sunset|photo|vista|lookout)\b/],
  ["wildlife", /\b(wildlife|moose|bear|whale|bird(ing)?|elk|bison|puffin|safari)\b/],
  ["road trip", /\b(drive|scenic road|loop road|parkway|highway|road trip)\b/],
];
/** Activities named in the place's own stored text (tagline, plan stops and notes). */
export function placeActivities(text: string): GearActivity[] {
  const t = text.toLowerCase();
  return ACTIVITY_WORDS.filter(([, re]) => re.test(t)).map(([a]) => a);
}

export function climateTags(climate: PlaceClimate | null | undefined, access: AccessKind): { tags: GearClimate[]; bands: GearBand[] } {
  if (!climate) return { tags: [], bands: access === "ferry" ? ["boat"] : [] };
  const bands = gearBands(climate, access);
  const tags = bands.filter((b): b is "warm" | "wet" | "cold" => b !== "boat");
  return { tags: tags.includes("warm") || tags.includes("cold") ? tags : [...tags, "mild"], bands };
}

function hash(s: string): number { let h = 2166136261; for (const c of s) h = Math.imul(h ^ c.charCodeAt(0), 16777619) >>> 0; return h; }

const ROCKBROS = new Map([...tripEssentialsCatalog, ...climateEssentialsCatalog, ...cyclingAccessories].map((p) => [p.id, p]));
export const TAGGED_IDS = Object.keys(GEAR_TAGS);

const REASON: Record<GearActivity, Record<L, string>> = {
  hiking: { en: "For hiking days", de: "Für Wandertage", fr: "Pour les journées de randonnée" },
  camping: { en: "For camping nights", de: "Für Nächte im Zelt", fr: "Pour les nuits en camping" },
  kayaking: { en: "For time on the water", de: "Für Zeit auf dem Wasser", fr: "Pour le temps sur l'eau" },
  winter: { en: "For snow and cold", de: "Für Schnee und Kälte", fr: "Pour la neige et le froid" },
  beach: { en: "For coast and beach days", de: "Für Küsten- und Strandtage", fr: "Pour les journées sur la côte" },
  photography: { en: "For viewpoints and photos", de: "Für Aussichtspunkte und Fotos", fr: "Pour les points de vue et les photos" },
  wildlife: { en: "For wildlife watching", de: "Für Tierbeobachtung", fr: "Pour l'observation de la faune" },
  "road trip": { en: "For days on the road", de: "Für Tage auf der Straße", fr: "Pour les journées sur la route" },
};

export type TripGearPick =
  | { kind: "rockbros"; product: GearProduct; reason: string | null; score: number }
  | { kind: "wildguarder"; product: WildguarderProduct; reason: string | null; score: number };

export type TripGearInput = { slug: string; topic: GearTopic; activities: GearActivity[]; climate?: PlaceClimate | null; access: AccessKind; locale?: L;
  /** The page's existing binocular (same product and link as before), used for the card or the text link. */
  binocular?: WildguarderProduct };
/**
 * Relevant = a page-topic or place activity match, a climate match other than "mild", or a generic product on a trip
 * whose climate is mild/unknown. Score: 5 for the topic's primary activity, 3 per other topic activity, 2 per place activity, 3 per hard climate match
 * (warm/wet/cold; all-climate products get no climate points), 1 for a mild match, 1 generic. Never padded: fewer
 * than three relevant products show only those; at most five.
 */
export function pickTripGear(input: TripGearInput) {
  const topicActs = TOPIC_ACTIVITIES[input.topic];
  const want = [...new Set([...topicActs, ...input.activities])];
  const { tags, bands } = climateTags(input.climate, input.access);
  const locale = input.locale ?? "en";
  const scored = TAGGED_IDS.flatMap((id) => {
    const tag = GEAR_TAGS[id];
    if (!tag.access.includes(input.access)) return [];
    const allClimate = tag.climate.length === ANY.length;
    const topicHit = tag.activities.filter((a) => topicActs.includes(a));
    const placeHit = tag.activities.filter((a) => input.activities.includes(a) && !topicActs.includes(a));
    const hardClimate = allClimate ? [] : tag.climate.filter((c) => c !== "mild" && tags.includes(c));
    const mild = !allClimate && tag.climate.includes("mild") && tags.includes("mild");
    const climateFits = tags.length === 0 || allClimate || tag.climate.some((c) => tags.includes(c));
    const relevant = (topicHit.length > 0 || placeHit.length > 0 || hardClimate.length > 0 || tag.generic) && climateFits;
    if (!relevant) return [];
    // The topic's primary activity (first in its list) weighs most: a tent beats a daypack on an RV/camping page.
    const score = topicHit.reduce((n, x) => n + (x === topicActs[0] ? 5 : 3), 0) + placeHit.length * 2 + hardClimate.length * 3 + (mild ? 1 : 0) + (tag.generic ? 1 : 0);
    const band = hardClimate[0] as GearBand | undefined;
    const act = [...topicHit, ...placeHit][0];
    const reason = band && input.climate ? bandReason(band, input.climate, locale) : act ? REASON[act][locale] : null;
    return [{ id, score, reason }];
  });
  void want;
  scored.sort((a, b) => b.score - a.score || hash(`${input.slug}:${input.topic}:${a.id}`) - hash(`${input.slug}:${input.topic}:${b.id}`));
  const picks: TripGearPick[] = [];
  for (const s of scored) {
    if (picks.length >= 5) break;
    if (s.id.startsWith("wg:")) {
      const w = input.binocular ?? wildguarderProducts.find((x) => `wg:${x.id}` === s.id);
      // One binocular at most.
      if (w && !picks.some((p) => p.kind === "wildguarder")) picks.push({ kind: "wildguarder", product: w, reason: s.reason, score: s.score });
      continue;
    }
    const p = ROCKBROS.get(s.id);
    if (p) picks.push({ kind: "rockbros", product: p, reason: s.reason, score: s.score });
  }
  // The WILDGUARDER binocular stays reachable as a text link when it is not a relevant card (partner coverage).
  const extra = picks.some((p) => p.kind === "wildguarder") ? null : input.binocular ?? wildguarderProducts[hash(input.slug) % wildguarderProducts.length];
  return { picks, extra, bands, wanted: want };
}

/** Catalog size per tag (report C3). */
export function tagCounts() {
  const count = (pred: (t: GearTag) => boolean) => TAGGED_IDS.filter((id) => pred(GEAR_TAGS[id])).length;
  const acts: GearActivity[] = ["hiking", "camping", "kayaking", "winter", "beach", "photography", "wildlife", "road trip"];
  return {
    activities: Object.fromEntries(acts.map((a) => [a, count((t) => t.activities.includes(a))])),
    climate: Object.fromEntries(ANY.map((c) => [c, count((t) => t.climate.includes(c))])),
    access: Object.fromEntries(ALL.map((a) => [a, count((t) => t.access.includes(a))])),
    generic: count((t) => t.generic),
    total: TAGGED_IDS.length,
  };
}
