/**
 * Honest map of every third-party partner the site can link to (partners-audit-1).
 *
 *   A – affiliate link with a configured ID / tracking code in this repo (link builder adds it)
 *   B – widget or API integration that needs a token (runtime secret or build variable, never stored here)
 *   C – plain outbound link, no tracking
 *   D – placeholder adapter for a program that was never approved; never rendered (dormant)
 *
 * Only A and B partners may be named as partners in the privacy policy and terms (privacyPartners.test.ts).
 * A partner is added here only with a real, approved affiliate configuration and a test that proves it.
 */
export type PartnerClass = "A" | "B" | "C" | "D";

export type PartnerEntry = {
  key: string;
  name: string;
  cls: PartnerClass;
  /** How the link or widget is built. */
  builder: string;
  /** Where the ID/token comes from (names only, never values). */
  idSource: string;
};

const AWIN = "Awin publisher ID constant (awin.ts) + advertiser ID";
export const PARTNERS: PartnerEntry[] = [
  { key: "motorhome_republic", name: "Motorhome Republic", cls: "A", builder: "webjet.ts motorhomeRepublicLink / withWebjetAffiliate (via countryPartners.rvLinkFor)", idSource: "Webjet affiliate code constant (webjet.ts)" },
  { key: "airport_rentals", name: "Airport Rentals", cls: "A", builder: "webjet.ts airportRentalsLink (via countryPartners.carLinkFor, travelpayouts.preparationLink)", idSource: "Webjet affiliate code constant (webjet.ts)" },
  { key: "expedia", name: "Expedia", cls: "A", builder: "expedia.ts buildExpediaHotelSearchUrl", idSource: "Expedia Group Travel Creator camref/creativeref constants (expedia.ts)" },
  { key: "vrbo", name: "Vrbo", cls: "A", builder: "vrbo.ts buildVrboSearchUrl", idSource: "Expedia Group Travel Creator camref/creativeref constants (vrbo.ts)" },
  { key: "viator", name: "Viator", cls: "A", builder: "viator.ts (pid/mcid search links), API-issued product URLs", idSource: "Viator partner ID constants (viator.ts); product URLs carry the API's own attribution" },
  { key: "campspot", name: "Campspot", cls: "A", builder: "awin.ts buildAwinLink (database offers, tripBuilder.ts)", idSource: `${AWIN} 22326` },
  { key: "roverpass", name: "RoverPass", cls: "A", builder: "awin.ts buildAwinLink (database offers, tripBuilder.ts)", idSource: `${AWIN} 32065` },
  { key: "harvest_hosts", name: "Harvest Hosts", cls: "A", builder: "awin.ts buildAwinLink (HarvestHostsCard HARVEST_HOSTS_URL)", idSource: `${AWIN} 111454` },
  { key: "rockbros", name: "ROCKBROS", cls: "A", builder: "awin.ts buildAwinLink (trip essentials, gear shop, promo)", idSource: `${AWIN} 58007` },
  { key: "wildguarder", name: "WILDGUARDER", cls: "A", builder: "awin.ts buildAwinLink (trip essentials, gear shop)", idSource: `${AWIN} 126831` },
  { key: "jackery", name: "Jackery", cls: "A", builder: "awin.ts buildAwinLink (database global service offers)", idSource: `${AWIN} 59183` },
  { key: "generali", name: "Generali Travel Insurance", cls: "A", builder: "awin.ts buildAwinLink (database global service offers)", idSource: `${AWIN} 49127` },
  { key: "bnesim", name: "BNESIM", cls: "A", builder: "awin.ts buildAwinLink (database global service offers)", idSource: `${AWIN} 99589` },
  { key: "outdooractive", name: "Outdooractive", cls: "A", builder: "awin.ts buildAwinLink (database global service offers)", idSource: `${AWIN} 29649` },
  { key: "aviasales", name: "Aviasales", cls: "A", builder: "travelpayouts.ts tpLink (+ sub_id)", idSource: "Travelpayouts tracked short link constant (travelpayouts.ts)" },
  { key: "airalo", name: "Airalo", cls: "A", builder: "travelpayouts.ts tpLink / preparationLink", idSource: "Travelpayouts tracked short link constant" },
  { key: "ekta", name: "EKTA", cls: "A", builder: "travelpayouts.ts tpLink / preparationLink", idSource: "Travelpayouts tracked short link constant" },
  { key: "radicalstorage", name: "Radical Storage", cls: "A", builder: "travelpayouts.ts tpLink / preparationLink", idSource: "Travelpayouts tracked short link constant" },
  { key: "klook", name: "Klook", cls: "A", builder: "travelpayouts.ts tpLink", idSource: "Travelpayouts tracked short link constant" },
  { key: "tiqets", name: "Tiqets", cls: "A", builder: "travelpayouts.ts tpLink", idSource: "Travelpayouts tracked short link constant" },
  { key: "gocity", name: "Go City", cls: "A", builder: "travelpayouts.ts tpLink", idSource: "Travelpayouts tracked short link constant" },
  { key: "bikesbooking", name: "BikesBooking", cls: "A", builder: "travelpayouts.ts tpLink", idSource: "Travelpayouts tracked short link constant" },
  { key: "economybookings", name: "EconomyBookings", cls: "A", builder: "travelpayouts.ts tpLink (retired car partner: rentalPolicy redirects stored rows to Airport Rentals)", idSource: "Travelpayouts tracked short link constant" },
  { key: "qeeq", name: "QEEQ", cls: "A", builder: "travelpayouts.ts tpLink (retired car partner: rentalPolicy redirects stored rows to Airport Rentals)", idSource: "Travelpayouts tracked short link constant" },
  { key: "viator_api", name: "Viator", cls: "B", builder: "viatorPlace.functions.ts (Partner API → noindex /experiences frames)", idSource: "VIATOR_API_KEY (runtime secret, not in repo)" },
  { key: "aviasales_api", name: "Aviasales", cls: "B", builder: "flights.functions.ts (cached fares; the link stays the tracked tpm.lv link)", idSource: "AVIASALES_API_TOKEN (runtime secret, not in repo)" },
  { key: "travelpayouts_script", name: "Travelpayouts", cls: "B", builder: "__root.tsx lazy link-rewriting script (lazyScript.ts)", idSource: "Travelpayouts account marker in the script URL (__root.tsx)" },
  { key: "getyourguide", name: "GetYourGuide", cls: "B", builder: "PartnerWidget.tsx (renders nothing without the partner ID)", idSource: "VITE_GYG_PARTNER_ID (build variable, not in repo .env)" },
  { key: "rei", name: "REI", cls: "C", builder: "database gear_purchase offers + LandingOfferCard (direct link; rei.ts adapter is dormant)", idSource: "none (REI_AFF_ID referenced only by the dormant adapter)" },
  { key: "hipcamp", name: "Hipcamp", cls: "D", builder: "hipcamp.ts (dormant, getAffiliateAdapter never returns it)", idSource: "HIPCAMP_AFF_ID referenced by the dormant adapter only; no program" },
  { key: "glamping_hub", name: "Glamping Hub", cls: "D", builder: "glamping_hub.ts (dormant)", idSource: "GLAMPING_HUB_AFF_ID referenced by the dormant adapter only; no program" },
  { key: "arrive_outdoors", name: "Arrive Outdoors", cls: "D", builder: "arrive_outdoors.ts (dormant)", idSource: "ARRIVE_OUTDOORS_AFF_ID referenced by the dormant adapter only; no program" },
  { key: "koa", name: "KOA", cls: "D", builder: "none (only in the unused static src/data/destinations.ts)", idSource: "none" },
];

/** Names that may be called partners in policy text: classes A and B only. */
export const NAMED_PARTNERS = [...new Set(PARTNERS.filter((p) => p.cls === "A" || p.cls === "B").map((p) => p.name))];
/** Names that must not be called partners: C and D (no tracking, or no program at all). */
export const NOT_PARTNERS = [...new Set(PARTNERS.filter((p) => p.cls === "C" || p.cls === "D").map((p) => p.name))].filter((n) => !NAMED_PARTNERS.includes(n));

const AWIN_MID: Record<string, string> = { "22326": "campspot", "32065": "roverpass", "111454": "harvest_hosts", "58007": "rockbros", "126831": "wildguarder", "59183": "jackery", "49127": "generali", "99589": "bnesim", "29649": "outdooractive" };
const TP_SUB: Record<string, string> = { aviasales: "aviasales", airalo: "airalo", ektatraveling: "ekta", radicalstorage: "radicalstorage", klook: "klook", tiqets: "tiqets", gocity: "gocity", bikesbooking: "bikesbooking", economybookings: "economybookings", qeeq: "qeeq" };
const HOSTS: [RegExp, string][] = [
  [/(^|\.)motorhomerepublic\.com$/, "motorhome_republic"], [/(^|\.)airportrentals\.com$/, "airport_rentals"],
  [/(^|\.)expedia\.com$/, "expedia"], [/(^|\.)vrbo\.com$/, "vrbo"], [/(^|\.)viator\.com$/, "viator"],
  [/(^|\.)getyourguide\.com$/, "getyourguide"], [/(^|\.)tp-em\.com$/, "travelpayouts_script"],
  [/(^|\.)rei\.com$/, "rei"], [/(^|\.)hipcamp\.com$/, "hipcamp"], [/(^|\.)glampinghub\.com$/, "glamping_hub"],
  [/(^|\.)arriveoutdoors\.com$/, "arrive_outdoors"], [/(^|\.)koa\.com$/, "koa"],
  [/(^|\.)campspot\.com$/, "campspot"], [/(^|\.)roverpass\.com$/, "roverpass"], [/(^|\.)harvesthosts\.com$/, "harvest_hosts"],
];

/**
 * Partner + class of an outbound URL. A partner's own site reached WITHOUT its tracking (e.g. campspot.com directly)
 * is reported as class C; tracked hosts (awin1.com, *.tpm.lv, …/affiliate, ?affiliate=) as the partner's class.
 */
export function classifyOutbound(href: string): { key: string; name: string; cls: PartnerClass; tracked: boolean } | null {
  let u: URL;
  try { u = new URL(href); } catch { return null; }
  const host = u.hostname.replace(/^www\./, "");
  const entry = (key: string) => PARTNERS.find((p) => p.key === key)!;
  if (host === "awin1.com") {
    const key = AWIN_MID[u.searchParams.get("awinmid") ?? ""];
    return key ? { key, name: entry(key).name, cls: "A", tracked: true } : { key: "awin_unknown", name: "Awin (unmapped advertiser)", cls: "A", tracked: true };
  }
  if (host.endsWith(".tpm.lv")) {
    const key = TP_SUB[host.split(".")[0]];
    return key ? { key, name: entry(key).name, cls: "A", tracked: true } : { key: "tp_unknown", name: "Travelpayouts (unmapped brand)", cls: "A", tracked: true };
  }
  const hit = HOSTS.find(([re]) => re.test(host));
  if (!hit) return null;
  const e = entry(hit[1]);
  const tracked =
    (e.key === "motorhome_republic" || e.key === "airport_rentals") ? u.searchParams.has("affiliate") :
    (e.key === "expedia" || e.key === "vrbo") ? u.pathname.startsWith("/affiliate") && u.searchParams.has("camref") :
    e.key === "viator" ? u.searchParams.has("pid") || u.searchParams.has("mcid") || u.searchParams.has("medium") :
    e.cls === "B";
  return { key: e.key, name: e.name, cls: tracked ? e.cls : e.cls === "D" ? "D" : "C", tracked };
}
