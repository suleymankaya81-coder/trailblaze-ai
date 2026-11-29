import { destinationGeo } from "@/lib/routes/paths";
import { regionName } from "@/lib/seo/breadcrumbs";
import { genuineSeason } from "./season";
// Search-phrase titles/descriptions for road-trip loop and gateway corridor pages.
// Keywords chosen from Semrush US data (Oct 2026); each page targets a distinct phrase to avoid overlap.

export const TITLE_MAX = 60;
export const DESCRIPTION_MAX = 160;
/** Shorter snippets are usually rewritten by Google; descriptions aim for at least this many characters. */
export const DESCRIPTION_MIN = 70;
export const BRAND = " — WildParkRoutes";

export const LOOP_KEYWORDS: Record<string, string> = {
  "utah-mighty-5-loop": "Utah Mighty 5 Road Trip",
  "grand-canyon-northern-arizona-loop": "Grand Canyon Road Trip",
  "california-sierra-parks-loop": "Yosemite Road Trip",
  "yellowstone-grand-teton-loop": "Yellowstone Road Trip",
  "colorado-rockies-loop": "Colorado Road Trip",
  "black-hills-badlands-loop": "Black Hills Road Trip",
  "pacific-northwest-parks-loop": "Pacific Northwest Road Trip",
  "north-cascades-loop": "North Cascades Road Trip",
  "oregon-cascades-loop": "Oregon Road Trip",
  "california-coast-loop": "Big Sur Road Trip",
  "southern-california-desert-loop": "Joshua Tree Road Trip",
  "eastern-sierra-loop": "Eastern Sierra Road Trip",
  "las-vegas-desert-parks-loop": "Las Vegas Road Trip",
  "southern-utah-scenic-byway-loop": "Utah Highway 12 Road Trip",
  "arizona-red-rock-loop": "Arizona Red Rock Road Trip",
  "new-mexico-enchantment-loop": "New Mexico Road Trip",
  "southern-new-mexico-loop": "Southern New Mexico Road Trip",
  "big-bend-loop": "Big Bend Road Trip",
  "texas-hill-country-loop": "Texas Hill Country Road Trip",
  "great-smoky-blue-ridge-loop": "Smoky Mountains Road Trip",
  "shenandoah-loop": "Shenandoah Road Trip",
  "new-england-mountains-loop": "New England Road Trip",
  "maine-coast-loop": "Maine Road Trip",
  "upper-peninsula-loop": "Upper Peninsula Road Trip",
  "florida-keys-everglades-loop": "Florida Keys Road Trip",
  "glacier-flathead-loop": "Glacier National Park Road Trip",
  "idaho-sawtooth-loop": "Idaho Road Trip",
  "alaska-kenai-denali-loop": "Alaska Road Trip",
  "hawaii-big-island-loop": "Big Island Road Trip",
  "ozarks-loop": "Ozarks Road Trip",
};

export const CORRIDOR_KEYWORDS: Record<string, string> = {
  "grand-circle-from-las-vegas": "Grand Circle Road Trip from Las Vegas",
  "california-icons-from-san-francisco": "San Francisco to Yosemite Road Trip",
  "florida-keys-loop-from-miami": "Miami to Key West Road Trip",
  "pacific-northwest-from-seattle": "Olympic & Rainier Road Trip from Seattle",
  "colorado-rockies-from-denver": "Colorado National Parks Road Trip",
  "arizona-red-rocks-from-phoenix": "Arizona Road Trip from Phoenix",
  "pacific-coast-highway-from-los-angeles": "Pacific Coast Highway Road Trip",
  "southern-california-desert-from-los-angeles": "Southern California Road Trip",
  "oregon-wonders-from-portland": "Oregon Coast Road Trip from Portland",
  "utah-mighty-5-from-salt-lake-city": "Utah Mighty 5 Road Trip from Salt Lake City",
  "southern-arizona-from-phoenix": "Southern Arizona Road Trip from Phoenix",
  "new-mexico-from-albuquerque": "New Mexico Road Trip from Albuquerque",
  "greater-yellowstone-from-bozeman": "Bozeman to Yellowstone Road Trip",
  "southern-colorado-from-denver": "Southern Colorado Road Trip from Denver",
  "black-hills-badlands-from-rapid-city": "Black Hills & Badlands Road Trip",
  "smokies-blue-ridge-from-atlanta": "Atlanta to Smoky Mountains Road Trip",
  "florida-springs-gulf-from-orlando": "Florida Road Trip from Orlando",
  "deep-south-from-new-orleans": "New Orleans & Deep South Road Trip",
  "new-england-acadia-from-boston": "New England Fall Foliage Road Trip",
  "cape-cod-coast-from-boston": "Cape Cod Road Trip from Boston",
  "shenandoah-history-from-washington-dc": "Shenandoah Road Trip from Washington, DC",
  "lake-michigan-circle-from-chicago": "Lake Michigan Road Trip from Chicago",
  "texas-hill-country-big-bend-from-austin": "Austin to Big Bend Road Trip",
  "alaska-glaciers-denali-from-anchorage": "Anchorage to Denali Road Trip",
};

/** First candidate that fits the limit; falls back to a word-trimmed version. */
export function fitText(candidates: string[], max: number): string {
  for (const c of candidates) if (c.length <= max) return c;
  const last = candidates[candidates.length - 1] ?? "";
  const cut = last.slice(0, max - 1);
  return `${cut.slice(0, cut.lastIndexOf(" ")).replace(/[,:;·—&-]+$/, "").trim()}…`;
}

function listNames(names: string[], max: number): string {
  const picked = names.slice(0, max);
  if (picked.length <= 1) return picked.join("");
  return `${picked.slice(0, -1).join(", ")} & ${picked.at(-1)}`;
}

const shortDays = (d: string) => d.replace(/\s*days?$/i, "").replace(/–/g, "-");

export function loopSearchTitle(slug: string, fallback: string, stopCount: number, days?: number): string {
  const kw = LOOP_KEYWORDS[slug] ?? fallback;
  return fitText([...(days ? [`${kw}: ${stopCount} Stops in ${days} Days${BRAND}`, `${kw}: ${stopCount} Stops, ${days} Days`] : []), `${kw}: ${stopCount}-Stop Itinerary & Map${BRAND}`, `${kw}: ${stopCount}-Stop Itinerary${BRAND}`, `${kw} Itinerary${BRAND}`, `${kw}${BRAND}`, kw], TITLE_MAX);
}

export function loopSearchDescription(slug: string, fallback: string, stopNames: string[]): string {
  const kw = LOOP_KEYWORDS[slug] ?? fallback;
  const n = stopNames.length;
  return fitText(
    [3, 2, 1].map((k) => `Plan a ${n}-stop ${kw.replace("Road Trip", "road trip")} via ${listNames(stopNames, k)}: days per stop, drive distances, route map and car or RV rental tips.`),
    DESCRIPTION_MAX,
  );
}

export function corridorKeyword(slug: string, fallback: string): string {
  return CORRIDOR_KEYWORDS[slug] ?? fallback;
}

export function corridorTitle(slug: string, fallback: string, idealDays: string): string {
  const kw = corridorKeyword(slug, fallback);
  const d = shortDays(idealDays);
  return fitText([`${kw}: ${d} Day Itinerary${BRAND}`, `${kw}: ${d} Days${BRAND}`, `${kw}${BRAND}`, kw], TITLE_MAX);
}

// Main destination pages target "{name} travel guide" / "plan a trip to {name}"; the four
// per-destination search pages own "things to do in {name}", "{name} itinerary",
// "best time to visit {name}" and "{name} glamping", so those phrases stay out of this metadata.
/**
 * Name used in titles: places whose slug carries a region or country suffix (two places with the same name,
 * e.g. "…-centro" and "…-extremadura") get " – Region" so titles stay unique within each family.
 */
export function titleName(name: string, slug?: string | null): string {
  const g = slug ? destinationGeo(slug) : null;
  if (!g || !slug) return name;
  const suffix = slug.endsWith(`-${g.region}`) || slug.endsWith(`-${g.country}`);
  if (!suffix) return name;
  const region = regionName(g.region);
  return name.toLowerCase().includes(region.toLowerCase()) ? name : `${name} – ${region}`;
}

/**
 * French/German place description from the stored translation: drops a doubled "Name : Name :" prefix and, when
 * the stored text is under DESCRIPTION_MIN, appends the stored tagline/region and what the page offers.
 */
export function localizedPlaceDescription(stored: string | null | undefined, f: { name: string; tagline?: string | null; region?: string | null }, locale: "de" | "fr"): string {
  const esc = f.name.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  let s = (stored ?? "").trim().replace(new RegExp(`^(${esc}\\s*:\\s*){2,}`, "i"), `${f.name} : `);
  const offer = locale === "fr" ? "Plan de voyage, carte, accès et climat." : "Reiseplan, Karte, Anreise und Klima.";
  if (s.length < DESCRIPTION_MIN) {
    const extra = [f.tagline && !s.includes(f.tagline) ? f.tagline : null, f.region && !s.includes(f.region) ? f.region : null].filter(Boolean).join(" · ");
    const base = s || `${f.name}${locale === "fr" ? " :" : ":"}`;
    s = fitText([`${base.replace(/[.\s]*$/, ".")} ${extra ? `${extra}. ` : ""}${offer}`, `${base.replace(/[.\s]*$/, ".")} ${offer}`], DESCRIPTION_MAX);
  }
  return fitText([s], DESCRIPTION_MAX);
}

export function destinationSearchTitle(name: string): string {
  // "Trip planner" intent (map, stays, RV) — "road trip"/"itinerary" stay with the /itinerary guide to avoid cannibalization.
  return fitText([`${name} Trip Planner: Map, Stays & RV${BRAND}`, `${name} Trip Planner & Map${BRAND}`, `${name} Trip Planner${BRAND}`, `${name} Trip Planner`, `${shortName(name, TITLE_MAX - 13)} Trip Planner`], TITLE_MAX);
}

/**
 * Place main-page title in every language: the place is the hub (name + what the page offers).
 * Never "road trip"/"itinerary" wording — that intent belongs to the place's /itinerary guide and the
 * road-trip pages. Stored German/French metaTitles ("X – Reiseplan", "X : itinéraire …") are not used.
 */
export function placeTitle(name: string, locale: "en" | "de" | "fr" = "en"): string {
  if (locale === "de") return fitText([`${name}: Reiseführer mit Karte & Anreise${BRAND}`, `${name}: Reiseführer${BRAND}`, `${name} Reiseführer`, `${shortName(name, TITLE_MAX - 13)}: Reiseführer`], TITLE_MAX);
  if (locale === "fr") return fitText([`${name} : guide de voyage, carte et accès${BRAND}`, `${name} : guide de voyage${BRAND}`, `${name} : guide de voyage`, `${shortName(name, TITLE_MAX - 18)} : guide de voyage`], TITLE_MAX);
  return destinationSearchTitle(name);
}

/** A long place name shortened for titles: bracketed parts dropped first, then whole words, ending in "…". */
export function shortName(name: string, max: number): string {
  // A " – Region" tail (titleName disambiguation) is kept; only the base name is shortened, eliding the middle
  // so the distinctive last words stay ("Parc … de la Martinique").
  const i = name.lastIndexOf(" – ");
  const tail = i > 0 ? name.slice(i) : "";
  const plain = (i > 0 ? name.slice(0, i) : name).replace(/\s*\([^)]*\)/g, "").trim();
  const room = max - tail.length;
  if (plain.length <= room) return plain + tail;
  const words = plain.split(/\s+/);
  let end: string[] = [];
  for (let k = words.length - 1; k > 0; k--) {
    if (`${words[0]} … ${[words[k], ...end].join(" ")}`.length > room) break;
    end = [words[k], ...end];
  }
  if (!end.length) return `${plain.slice(0, Math.max(1, room - 1)).trimEnd()}…${tail}`;
  return `${words[0]} … ${end.join(" ")}${tail}`;
}

export function destinationSearchDescription(name: string, tagline: string | null, bestSeason: string | null): string {
  const base = (tagline ?? "").trim().replace(/[.!]?$/, ".");
  const stored = genuineSeason(bestSeason);
  const season = stored ? ` When to go: ${stored}.` : "";
  const plan = ` Plan a trip to ${name}: when to go, a day-by-day plan, stays, RV rentals and the road trip map.`;
  return fitText(
    [
      `${base}${season}${plan}`,
      `${base}${plan}`,
      `${base} Plan a trip to ${name}: day-by-day plan, stays and RV rentals.`,
      `Plan a trip to ${name}: when to go, a day-by-day plan, stays, RV rentals and the road trip map.${season}`,
      `${name} travel guide: when to go, a day-by-day plan, stays, RV rentals and the road trip map.`,
    ],
    DESCRIPTION_MAX,
  );
}

export function corridorDescription(slug: string, fallback: string, idealDays: string, code: string, stopNames: string[]): string {
  const kw = corridorKeyword(slug, fallback);
  const d = shortDays(idealDays);
  const via = stopNames.slice(1);
  return fitText(
    [3, 2, 1].map((k) => `${kw}: a ${d} day loop from ${code} via ${listNames(via, k)}, back to the same airport. Stops, drive times, map and rental tips.`),
    DESCRIPTION_MAX,
  );
}
