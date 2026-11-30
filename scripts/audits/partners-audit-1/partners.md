# Partner inventory (partners-audit-1)

**Classes**

| Class | Meaning |
|---|---|
| A | Affiliate link with a configured ID or tracking code in this repo |
| B | Widget or API that needs a token |
| C | Plain outbound link, no tracking |
| D | Placeholder adapter, never rendered |

**Sources**
- **Code:** every link builder, adapter and widget in `src/`.
- **Rendered fixtures:** captured live loader data for 34 family pages + 10 Acadia pages + 6 place pages (en/de/fr). Rendered by `src/test/partners/partnerLinks*.test.ts`; raw counts in `data/fixture-families*.json`.
- **Live sample:** a read-only GET of 1 URL from every child sitemap plus home, legal, gear-shop and experience frames, en/de/fr (`tools/crawl_outbound.py` → `data/live-sample.jsonl`; summary in the "Live sample" section below).

**How IDs are reported**
- No secret value is printed.
- "Constant" means a public tracking code written in a builder file. These codes appear in every link the site emits, so they are not secrets.
- "Runtime secret" means the code reads a variable that is **not** in the repo `.env`. The repo `.env` holds only the Supabase URL/publishable keys, the Supabase project IDs and a Google Analytics connector key.

## Inventory

| Partner | Class | Component(s) | Link builder | ID / tracking source | Real ID in repo? |
|---|---|---|---|---|---|
| Motorhome Republic | A | TopShowcase, booking steps, FlyDrive/route cards, hubs and A–Z lead cards, MHR promo, trip-builder | `webjet.ts` `motorhomeRepublicLink` / `withWebjetAffiliate` via `countryPartners.rvLinkFor` | Webjet affiliate code constant (`affiliate=` param) | yes |
| Airport Rentals | A | same + preparation rows | `webjet.ts` `airportRentalsLink` via `carLinkFor` / `preparationLink`; retired car partners redirect here (`rentalPolicy.ts`) | Webjet affiliate code constant | yes |
| Expedia | A | stays cards (place, fly-and-drive, no-reservation), glamping stays | `expedia.ts` `buildExpediaHotelSearchUrl` | Expedia Group Travel Creator camref/creativeref constants | yes |
| Vrbo | A | stays cards, glamping stays, routes | `vrbo.ts` `buildVrboSearchUrl` | Expedia Group Travel Creator camref/creativeref constants | yes |
| Viator (links) | A | tour cards / "open listings" links | `viator.ts` (pid/mcid), API-issued product URLs | Viator partner ID constants; API URLs keep their own attribution | yes |
| Viator (Partner API) | B | `/experiences/place/$slug`, `/experiences/home`, corridor frames (noindex) | `viatorPlace.functions.ts`, `corridorExperiences.functions.ts` | `VIATOR_API_KEY` runtime secret | referenced; value not in repo (live frames return listings, so it is set in production) |
| Campspot | A | campground offers (DB rows `network=awin`), trip-builder | `awin.ts` `buildAwinLink` | Awin publisher constant + advertiser 22326 | yes |
| RoverPass | A | campground offers, trip-builder | `buildAwinLink` | Awin + advertiser 32065 | yes |
| Harvest Hosts | A | HarvestHostsCard (place, rv-camping, guides) | `buildAwinLink` (`HARVEST_HOSTS_URL`) | Awin + advertiser 111454, promo code in URL | yes |
| ROCKBROS | A | trip essentials, gear shop, promo bar | `buildAwinLink` | Awin + advertiser 58007 | yes |
| WILDGUARDER | A | trip essentials (binocular text link), gear shop | `buildAwinLink` | Awin + advertiser 126831 | yes |
| Jackery | A | global service offers (DB) | `buildAwinLink` | Awin + advertiser 59183 | yes (rendered only if a DB row exists; see live sample) |
| Generali Travel Insurance | A | global service offers (DB) | `buildAwinLink` | Awin + advertiser 49127 | yes (same) |
| BNESIM | A | global service offers (DB) | `buildAwinLink` | Awin + advertiser 99589 | yes (same) |
| Outdooractive | A | global service offers (DB) | `buildAwinLink` | Awin + advertiser 29649 | yes (same) |
| Aviasales | A | flight chips and steps on every travel family | `travelpayouts.ts` `tpLink` (+ `sub_id`) | Travelpayouts tracked short-link constant | yes |
| Aviasales fares | B | price line on flight cards (data only; the link stays the tpm.lv link) | `flights.functions.ts` | `AVIASALES_API_TOKEN` runtime secret | referenced; not in repo |
| Airalo | A | before-the-road row (eSIM) | `tpLink` / `preparationLink` | Travelpayouts short-link constant | yes |
| EKTA | A | before-the-road row (insurance) | `tpLink` / `preparationLink` | Travelpayouts short-link constant | yes |
| Radical Storage | A | before-the-road row (luggage) | `tpLink` / `preparationLink` | Travelpayouts short-link constant | yes |
| Klook | A | tour/ticket chips on place pages | `tpLink` | Travelpayouts short-link constant | yes |
| Tiqets | A | tour/ticket chips on place pages | `tpLink` | Travelpayouts short-link constant | yes |
| Go City | A | ticket chips (city places) | `tpLink` | Travelpayouts short-link constant | yes |
| BikesBooking | A | bike rental chips | `tpLink` | Travelpayouts short-link constant | yes |
| EconomyBookings, QEEQ | A (retired) | none: stored rows are redirected to Airport Rentals (`rentalPolicy.ts`) | `tpLink` constants only | Travelpayouts short-link constants | constants exist; not rendered as their own brand |
| Travelpayouts link script | B | `__root.tsx`, lazily via `lazyScript.ts` after hydration | script URL with the account marker | Travelpayouts marker constant | yes |
| GetYourGuide widget | B (inactive) | `PartnerWidget.tsx` | GYG widget script | `VITE_GYG_PARTNER_ID` build variable | **not set**: not in repo `.env` and no widget in live HTML, so it renders nothing |
| REI | C | gear_purchase offers (DestinationPageView `OfferCta`, `LandingOfferCard`) | direct `external_url`; `track.functions.ts` returns it untouched | none (`REI_AFF_ID` read only by the dormant adapter) | no |
| Hipcamp | D | none | `hipcamp.ts` (now `dormant: true`) | `HIPCAMP_AFF_ID` referenced by the dormant adapter only; no program | no |
| Glamping Hub | D | none | `glamping_hub.ts` (`dormant: true`) | `GLAMPING_HUB_AFF_ID` (dormant adapter only) | no |
| Arrive Outdoors | D | none | `arrive_outdoors.ts` (`dormant: true`) | `ARRIVE_OUTDOORS_AFF_ID` (dormant adapter only) | no |
| KOA | D | none: only in `src/data/destinations.ts`, which nothing imports | none | none | no |
| Great Campsite | — | not present anywhere in the repo | — | — | — |
| Kayak, GoRVRentals | C | Canadian price-basis note on place pages ("Car averages", "RV averages" source links) | plain `<a>` | none (citations, not offers) | no |
| Editorial / official | C | nps.gov, recreation.gov, Parks Canada and other official sites, Google Maps directions, Wikimedia/Wikipedia/Wikivoyage photo credits and sources, OpenStreetMap credits, paidforadvertising.com, NASA POWER / OurAirports sources | plain `<a>` | none | n/a |

**Counts by class**

| Class | Count | Partners |
|---|---|---|
| A | 24 brands | Motorhome Republic, Airport Rentals, Expedia, Vrbo, Viator, Campspot, RoverPass, Harvest Hosts, ROCKBROS, WILDGUARDER, Jackery, Generali, BNESIM, Outdooractive, Aviasales, Airalo, EKTA, Radical Storage, Klook, Tiqets, Go City, BikesBooking, EconomyBookings, QEEQ |
| B | 4 integrations | Viator Partner API, Aviasales fare API, Travelpayouts script, GetYourGuide widget (inactive) |
| C | REI + commercial price sources + editorial/official links | |
| D | 4 | Hipcamp, Glamping Hub, Arrive Outdoors, KOA |

In the class A count:
- EconomyBookings and QEEQ are retired: their constants exist, but their stored rows are redirected to Airport Rentals.
- Jackery, Generali, BNESIM and Outdooractive render only when a database row exists (see the live sample).

## Rendered fixtures: links per page family

All families, en/de/fr. Every count comes from a test-rendered page.

| Family (fixtures) | Pages | A links | B frames | C links | D | A/B partners | C commercial hosts |
|---|---|---|---|---|---|---|---|
| A–Z / list pages | 7 | 7 | 0 | 0 | 0 | Motorhome Republic | — |
| acadia best-time | 1 | 23 | 1 | 2 | 0 | Airport Rentals, Aviasales, Campspot, Harvest Hosts, Motorhome Republic, ROCKBROS, RoverPass, Viator, Vrbo, WILDGUARDER | — |
| acadia corridor | 1 | 21 | 1 | 2 | 0 | Airalo, Airport Rentals, Aviasales, Motorhome Republic, ROCKBROS, Viator, Vrbo, WILDGUARDER | — |
| acadia fly-drive | 1 | 22 | 1 | 5 | 0 | Airport Rentals, Aviasales, Expedia, Motorhome Republic, ROCKBROS, Radical Storage, Viator, Vrbo, WILDGUARDER | — |
| acadia glamping | 1 | 23 | 1 | 1 | 0 | Airport Rentals, Aviasales, Campspot, Expedia, Harvest Hosts, Motorhome Republic, ROCKBROS, RoverPass, Viator, Vrbo, WILDGUARDER | — |
| acadia itinerary | 1 | 23 | 1 | 1 | 0 | Airport Rentals, Aviasales, Campspot, Harvest Hosts, Motorhome Republic, ROCKBROS, RoverPass, Viator, Vrbo, WILDGUARDER | — |
| acadia loop | 1 | 21 | 1 | 1 | 0 | Airalo, Airport Rentals, Aviasales, Motorhome Republic, ROCKBROS, Viator, Vrbo, WILDGUARDER | — |
| acadia no-res | 1 | 22 | 1 | 5 | 0 | Airport Rentals, Aviasales, Expedia, Motorhome Republic, ROCKBROS, Radical Storage, Viator, Vrbo, WILDGUARDER | — |
| acadia place | 1 | 30 | 2 | 12 | 0 | Airalo, Airport Rentals, Aviasales, Campspot, EKTA, Expedia, Harvest Hosts, Klook, Motorhome Republic, ROCKBROS, Radical Storage, RoverPass, Tiqets, Viator, Vrbo, WILDGUARDER | — |
| acadia rv | 1 | 23 | 1 | 4 | 0 | Airport Rentals, Aviasales, Campspot, Harvest Hosts, Motorhome Republic, ROCKBROS, RoverPass, Viator, Vrbo, WILDGUARDER | — |
| acadia things-to-do | 1 | 21 | 1 | 1 | 0 | Airport Rentals, Aviasales, Motorhome Republic, ROCKBROS, Viator, Vrbo, WILDGUARDER | — |
| area best-time | 4 | 4 | 0 | 0 | 0 | Motorhome Republic | — |
| corridors | 2 | 42 | 2 | 4 | 0 | Airalo, Airport Rentals, Aviasales, Motorhome Republic, ROCKBROS, Viator, Vrbo, WILDGUARDER | — |
| country/region hubs | 4 | 4 | 0 | 120 | 0 | Motorhome Republic | — |
| fly-and-drive | 2 | 42 | 2 | 8 | 0 | Airport Rentals, Aviasales, Expedia, Motorhome Republic, ROCKBROS, Radical Storage, Viator, Vrbo, WILDGUARDER | — |
| no-reservation | 5 | 101 | 5 | 15 | 0 | Airport Rentals, Aviasales, Expedia, Motorhome Republic, ROCKBROS, Radical Storage, Viator, Vrbo, WILDGUARDER | — |
| place pages + place guides | 10 | 245 | 16 | 66 | 0 | Airalo, Airport Rentals, Aviasales, Campspot, EKTA, Expedia, Harvest Hosts, Klook, Motorhome Republic, ROCKBROS, Radical Storage, RoverPass, Tiqets, Viator, Vrbo, WILDGUARDER | ca.kayak.com 2, gorvrentals.com 2 |
| road-trips | 2 | 42 | 2 | 2 | 0 | Airalo, Airport Rentals, Aviasales, Motorhome Republic, ROCKBROS, Viator, Vrbo, WILDGUARDER | — |
| rv-camping | 2 | 46 | 2 | 8 | 0 | Airport Rentals, Aviasales, Campspot, Harvest Hosts, Motorhome Republic, ROCKBROS, RoverPass, Viator, Vrbo, WILDGUARDER | — |
| trip-builder | 1 | 12 | 0 | 5 | 0 | Airport Rentals, Campspot, Harvest Hosts, Motorhome Republic, RoverPass | — |

No fixture renders a class D link, and every tracked link maps to a class A/B registry entry (tests).

## Live sample (read-only, 2026-11-30)

Pages sampled: 144 ok, 3 failed; languages: {'en': 61, 'de': 41, 'fr': 42}

| Class | Partner / link type | Links | Pages | rel values |
|---|---|---|---|---|
| A | Motorhome Republic | 165 | 141 | `sponsored noopener` 144, `sponsored nofollow noopener noreferrer` 14, `noopener noreferrer` 6 |
| A | ROCKBROS | 122 | 13 | `sponsored nofollow noopener noreferrer` 122 |
| A | Airport Rentals | 31 | 11 | `sponsored nofollow noopener noreferrer` 30, `sponsored nofollow noopener` 1 |
| A | WILDGUARDER | 17 | 13 | `sponsored nofollow noopener noreferrer` 17 |
| A | Aviasales | 15 | 10 | `sponsored nofollow noopener noreferrer` 15 |
| A | Vrbo | 14 | 11 | `sponsored nofollow noopener noreferrer` 9, `sponsored noopener noreferrer` 5 |
| A | Campspot | 10 | 8 | `sponsored nofollow noopener noreferrer` 7, `sponsored nofollow noopener` 3 |
| A | RoverPass | 10 | 8 | `sponsored nofollow noopener noreferrer` 7, `sponsored nofollow noopener` 3 |
| A | Harvest Hosts | 10 | 8 | `sponsored nofollow noopener noreferrer` 7, `sponsored nofollow noopener` 3 |
| A | Expedia | 7 | 7 | `sponsored noopener noreferrer` 5, `sponsored nofollow noopener noreferrer` 2 |
| A | Viator | 6 | 2 | `sponsored nofollow noopener noreferrer` 6 |
| A | Radical Storage | 5 | 5 | `sponsored nofollow noopener noreferrer` 5 |
| A | Klook | 3 | 3 | `sponsored nofollow noopener noreferrer` 3 |
| A | Tiqets | 3 | 3 | `sponsored nofollow noopener noreferrer` 3 |
| A | EKTA | 3 | 3 | `sponsored nofollow noopener noreferrer` 3 |
| A | Airalo | 3 | 3 | `sponsored nofollow noopener noreferrer` 3 |
| B | Viator (API frame) | 16 | 13 | `(none)` 16 |
| C | editorial: google.com | 9583 | 127 | `noopener noreferrer` 9552, `nofollow noopener noreferrer` 31 |
| C | editorial: wikimedia.org | 26 | 13 | `noopener noreferrer` 26 |
| C | editorial: nps.gov | 10 | 4 | `noopener noreferrer` 7, `sponsored nofollow noopener noreferrer` 3 |
| C | other: northcoast500.com | 9 | 1 | `noopener noreferrer` 9 |
| C | editorial: paidforadvertising.com | 1 | 1 | `noopener noreferrer` 1 |

| Family | Pages | A | B | C | D | Partners (A/B) |
|---|---|---|---|---|---|---|
| area-best-time | 1 | 1 | 0 | 0 | 0 | Motorhome Republic |
| country-hub | 119 | 119 | 0 | 9549 | 0 | Motorhome Republic |
| experiences | 3 | 0 | 0 | 0 | 0 |  |
| fly-and-drive | 1 | 22 | 1 | 5 | 0 | Airport Rentals, Aviasales, Expedia, Motorhome Republic, ROCKBROS, Radical Storage, Viator (API frame), Vrbo, WILDGUARDER |
| guide-best-time | 1 | 23 | 1 | 2 | 0 | Airport Rentals, Aviasales, Campspot, Harvest Hosts, Motorhome Republic, ROCKBROS, RoverPass, Viator, Viator (API frame), Vrbo, WILDGUARDER |
| guide-glamping | 1 | 23 | 1 | 1 | 0 | Airport Rentals, Aviasales, Campspot, Expedia, Harvest Hosts, Motorhome Republic, ROCKBROS, RoverPass, Viator (API frame), Vrbo, WILDGUARDER |
| guide-itinerary | 1 | 23 | 1 | 1 | 0 | Airport Rentals, Aviasales, Campspot, Harvest Hosts, Motorhome Republic, ROCKBROS, RoverPass, Viator (API frame), Vrbo, WILDGUARDER |
| guide-things-to-do | 1 | 21 | 1 | 1 | 0 | Airport Rentals, Aviasales, Motorhome Republic, ROCKBROS, Viator, Viator (API frame), Vrbo, WILDGUARDER |
| home | 3 | 36 | 3 | 9 | 0 | Motorhome Republic, ROCKBROS, Viator (API frame), WILDGUARDER |
| landing-or-static | 6 | 6 | 0 | 1 | 0 | Motorhome Republic |
| no-reservation | 1 | 22 | 1 | 5 | 0 | Airport Rentals, Aviasales, Expedia, Motorhome Republic, ROCKBROS, Radical Storage, Viator (API frame), Vrbo, WILDGUARDER |
| place | 3 | 90 | 6 | 36 | 0 | Airalo, Airport Rentals, Aviasales, Campspot, EKTA, Expedia, Harvest Hosts, Klook, Motorhome Republic, ROCKBROS, Radical Storage, RoverPass, Tiqets, Viator (API frame), Vrbo, WILDGUARDER |
| road-trips | 1 | 3 | 0 | 10 | 0 | Expedia, Motorhome Republic, Vrbo |
| rv-camping | 1 | 23 | 1 | 4 | 0 | Airport Rentals, Aviasales, Campspot, Harvest Hosts, Motorhome Republic, ROCKBROS, RoverPass, Viator (API frame), Vrbo, WILDGUARDER |
| trip-builder | 1 | 12 | 0 | 5 | 0 | Airport Rentals, Campspot, Harvest Hosts, Motorhome Republic, RoverPass |

Class C links per family (non-editorial commercial hosts only):
- road-trips: other: northcoast500.com 9

**Notes on the live sample**
- 147 URLs: 1 per child sitemap plus fixed pages. Most sitemaps start with a country hub, so hubs dominate.
- 3 URLs failed with 404: `/de/privacy`, `/fr/privacy` and `/gear-shop`. Those pages do not exist under these paths.
- The 16 "Viator (API frame)" rows are the noindex `/experiences/place/...` frames, which load Viator Partner API listings.
- **Class D: 0 links.** No hipcamp.com, glampinghub.com, arriveoutdoors.com or koa.com link appears on any sampled page.
- **REI: 0 links.** No REI link appears in the sample. REI offers render only for places whose database rows carry `gear_purchase` REI offers.
- Not seen in any sampled page, although their IDs are configured: Go City, BikesBooking, Jackery, Generali, BNESIM, Outdooractive (DB-driven), and EconomyBookings and QEEQ (retired, redirected).
- **rel findings (reported, not changed):**
  1. On the Acadia place page (en/de/fr), 2 Motorhome Republic links carry the affiliate code but `rel="noopener noreferrer"`, without `sponsored`. They come from database offer rows whose network is not `awin`.
  2. The "Park Pass" service row (network `info`) links to `nps.gov/planyourvisit/passes.htm` with `sponsored nofollow`, although it is an official, untracked link.
  3. The partner-coverage tests (`partner-targets.before.json`) count every `rel=sponsored` link as a partner target. Changing either rel would show up as a coverage change, so both are left for an owner decision.
- `northcoast500.com` (9 links on the North Coast 500 road-trip page) is the route's own tourism site: an editorial class C link, kept.
