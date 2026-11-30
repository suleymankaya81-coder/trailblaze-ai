# traveler-1: a traveler who will book

Branch `traveler-1`, created from `origin/main` at 1041f72a (includes ux-commerce-1).

**Rules kept**
- No merge, no publish, no database writes, no AI calls, no service role key.
- No SEO output changed. No file under `src/lib/seo` that builds titles, descriptions, canonicals, robots, sitemaps, JSON-LD or hreflang was touched, and the family eligibility functions are unchanged.
- No affiliate ID or tracking changed, and no placeholder partner link was added.

**How it was checked**
- The 10 Acadia pages were captured live (read-only GET, 2026-11-30) into `src/test/fixtures/traveler/acadia/` and rendered with each route's own component.
- The same fixtures were rendered on `origin/main` for the "before" side.

**Results**

| Check | Result |
|---|---|
| Typecheck | 0 errors |
| Vitest | 762 passed, 3 skipped, 0 failed, including `seoInvariants`, `linkGraph`, `legacyRedirects`, sitemap and family tests, all unchanged |
| Python tests | OK (content-pipeline, oceania, rest-europe, i18n, airports) |
| Production build | OK |

JS versus current main (gzip):

| | main | traveler-1 | Change |
|---|---|---|---|
| Total | 1,014,045 | 1,018,016 | **+4.0 KB** |
| Index chunk | 472,639 | 472,524 | **−0.1 KB** |

The first build was +11.5 KB total. Removing the now-unused built-in stay/rental/gear/toolkit photo sets (120 KB → 21 KB raw) brought it under the limit.

---

## Part A: maps that always show something

### A1. Cause, found in the code

1. **Route array identity.** Loop and corridor pages build `line = stops.map(...)` on every render. `RoadTripMap` listed `route` as an effect dependency, so every parent re-render tore the map down, rebuilt it and restarted the 4 s timer. Place pages pass the stored `dest.route`, which keeps its identity, and they worked.
2. **"Ready" waited for every tile.** It used `map.isStyleLoaded() && map.areTilesLoaded()`. A multi-state loop needs many tiles, so the 4 s primary timeout expired first and the map switched to OSM raster tiles.
3. **One error was enough to give up.** On the raster stage, any single basemap tile error (rate-limited OSM tiles) turned the map into the empty "could not be loaded" box.
4. **Corridors set `from == to`.** This is handled: the stops extend the bounds.
5. **No CSP or header limits.** None exist in the repo.

### A2. Fix

- The effect now depends on `JSON.stringify(route)`, the route's value.
- Ready = style loaded + at least one visible tile (`mapIsReady`).
- Single tile errors are ignored once tiles are showing (`errorAction`).
- Timeouts are 8 s / 15 s.
- Three stages: vector tiles → raster tiles → **schematic SVG** (`RouteSchematic`). The schematic needs no external host. It shows numbered stops joined in order, stop names, the stored drive summary (place page) or a labelled straight-line km total (loops, corridors).
- "Try again" and "Open in Google Maps" are always shown.
- Diagnostics: `map_error` GA4 event plus `console.warn`, with message (≤150 chars), source id, style, stage and page type. No personal data.

### A3. Verification without external network

The tile hosts are blocked in this sandbox. Two checks were run:

**Unit tests** (`mapResilience.test.ts`) cover the ready/error rules, the stages, the diagnostics payload, the SVG output and the no-coordinates case.

**Real Chromium run** (`tools/map-check.cjs`) bundles the real component with esbuild and intercepts tile requests:

| State | How it was simulated | Result |
|---|---|---|
| Tiles OK | style and tiles served locally | ready in 0.9 s |
| Tiles fail | all tile hosts blocked | schematic SVG in 1.1 s, with "Try again" and "Open in Google Maps", 2 `map_error` events |
| No coordinates | no stored stops | actions card in 0.7 s, never an empty box |

Screenshots are in `map-check/`.

---

## Part B: tours that match the page

- Guide tour frames now pass `?topic=` and, for itineraries, `&terms=` with the page's stop names.
- Topic mapping:

  | Page | Topic |
  |---|---|
  | best-time | `best_time` |
  | things-to-do | `things_to_do` |
  | itinerary and loops | `itinerary` |
  | rv-camping | `rv_camping` |
  | fly-and-drive / no-reservation | `access` |
  | glamping | `glamping` |

- Ranking: topic keyword score, then the provider's own rating, then its review count (`viatorTopics.ts`).
- The pool is the place's cached, relevance-filtered listings, so the place-identity checks still apply first. One search fills up to 12 listings (was 6) with the same API call.
- **De-duplication:** `firstCardPlan` assigns lead cards across all topics of a place, so no listing leads more than two. Ties rotate by hash(place + topic).
- Up to six cards in a horizontal carousel. With no topic match, the place order is used (the previous behaviour).
- Tests use the captured pools (`viatorTopics.test.ts`).
- Which tours each page shows for Acadia, Zion, Yellowstone and Banff: `tours-per-page.md`. Example for Acadia:
  - best-time leads with "Bar Harbor Premium Tour with Cadillac Mountain";
  - things-to-do with the e-bike tour;
  - access pages with the Bar Harbor audio tour;
  - itinerary with the full driving tour.
- Limitation: the place's own pool is the only source; there are no extra API calls per topic. Places with three or fewer listings can only reorder them.

---

## Part C: gear that matches the trip

### C1. Tags

Every trip-essentials product is tagged with activities, climate, access and a generic flag (`GEAR_TAGS` in `tripGear.ts`).

- Night-vision binoculars and cycling sunglasses are **not generic**.
- Binoculars appear only for wildlife/photography topics. Otherwise they stay a text link, so WILDGUARDER coverage is kept.

### C2. Picker

`pickTripGear` scores page-topic activities (primary activity highest), the place's own activities (from its stored text), hard climate matches and access.

- Deterministic hash rotation among equal scores.
- 3–5 cards, never padded.
- Used on the place page, fly-and-drive, no-reservation, rv-camping, all guides, loops and corridors.

### C3. Catalog size per tag (22 tagged products)

| Tag | Products |
|---|---|
| hiking | 8 |
| camping | 8 |
| photography | 5 |
| winter | 4 |
| beach | 4 |
| road trip | 4 |
| wildlife | 3 (night-vision binoculars only) |
| kayaking | 2 |
| warm / wet / cold / mild climate | 17 / 10 / 14 / 15 |
| generic | 4 |

New in this round: five existing Gear Shop products with link data (same `gearShopLink` Awin builder): tent, sleeping pad, camp stove, down sleeping bag, fleece-lined gloves.

**Gaps.** Please supply product links or feeds from an approved partner:

1. **Kayak/water:** PFD/life jacket, kayak dry deck bag, paddle leash.
2. **Wildlife (daytime):** standard daytime binoculars (8×42 or 10×42).
3. **Winter:** traction spikes/microspikes, insulated jacket, warm beanie.
4. **Sun/warm:** lightweight long-sleeve sun shirt (UPF).
5. **Boat/ferry:** motion-sickness aid (likely pharmacy or retail, not ROCKBROS).
6. **Camping:** headlamp, camp lantern.

For each, provide the advertiser/network ID, the product URL and an image URL, or a feed export like the ROCKBROS feed.

### C4. Tests

`tripGear.test.ts` covers each band and topic, never padding, determinism and rotation. The seven Acadia guides and families now show at least five different pick lists (`gear-acadia.md`).

---

## Part D: pages that look different, with the right facts

### D1. Hero images (`guidePhotos.ts`)

- **Place page:** keeps the place's own hero.
- **Guides without their own cover:** rotate through the place's credited gallery per family. The place hero stays visible as a small round thumbnail, because the guide's JSON-LD names it and JSON-LD must only list displayed photos. `head`/JSON-LD are unchanged.
- **Loops:** the first stop's photo.
- **Corridors:** the first non-gateway stop with a usable photo of its own.
- **New England corridor.** The person-on-rocks photo is the stored hero of `white-mountains`: "White Sandstone Mountains, Gerakas" (Zakynthos, Greece). It is now in `src/data/photo-exclusions.json`. The corridor hero and stop cards skip it; the corridor hero is now Acadia.
  - Still open: the `white-mountains` place page itself and the corridor's `og:image` still use that stored photo. This needs a database photo replacement (no DB writes here), and the `og:image` is SEO output.

### D2. Snapshot strips (`familySnapshot.ts`)

| Family | Strip items |
|---|---|
| RV | camping score, campgrounds listed, RV offers, airport + drive, stay (no vehicle note) |
| no-reservation | demand, what needs booking (stored headline), stored season, airport |
| itinerary | days, stops in the plan, airport |
| best-time | warmest / driest month, season, airport |
| fly-and-drive | closest airport, drive, scheduled alternatives, stay |

A test checks that the five strips differ.

### D3. Reservation sections

- **RV page:** "Campground reservations" shows only stored sentences about booking campsites (`campgroundSentences`). Acadia's note is a Cadillac Mountain vehicle reservation, so its RV page now shows one line plus "Full reservation guide" → `/no-reservation/acadia` (from `noReservationFamily`).
- **Fly-and-drive:** one line.
- **No-reservation:** keeps the full callout.
- The FAQ answers still repeat the note: they mirror FAQPage JSON-LD (SEO output), so they were left as they are.

### D4. Climate on guides

- Guides embed `ClimateAverages`, with the same NASA attribution:
  - best-time: in full, right after the answer;
  - itinerary, things-to-do and glamping: compact (highs, lows, rain).
- "Plan deeper" gets "Climate averages for <place>" (`#climate`).
- The area chip is labelled by its real level: "Regional climate averages: Maine", or "National climate overview: United States" when only the country page exists. It never implies local data.

### D5. Contextual links (`contextLinks.ts`, family decisions only)

- The first guide section that mentions reservations, permits, timed entry or a summit links once to the no-reservation guide.
- The RV page links to no-reservation and best-time.
- The best-time guide links to its climate table.

---

## Part E: arrival airports with real service

### E1. Data

- `davidmegginson.github.io` was reachable; `ourairports.com` is blocked by the proxy.
- `scripts/airports/build_scheduled_airports.py` wrote `src/data/airports-scheduled.json`: 3,960 airports with an IATA code in the covered countries, 1,655 with scheduled service. Retrieved 2026-11-30; public domain.
- The file is server-only (`airports.server.ts`). A test checks it is never imported by client code.

### E2. Alternatives

- `getDestinationPageData` adds `arrival` (scheduled flag plus the nearest two scheduled airports within 400 km).
- When the nearest airport has no scheduled service:
  - fly-and-drive, no-reservation and place pages show "Alternatives with scheduled flights";
  - distances are labelled "distance", because no drive time is stored for them;
  - the fly-and-drive strip lists them.
- Fly-and-drive URLs and eligibility are unchanged.

### E3. Hubs

`computeHubStats` counts only scheduled airports when at least one exists.

**Before/after on live data** (3,156 places in the fly-and-drive list):

| Result | Places |
|---|---|
| Arrival airport has scheduled service | 3,148 |
| No scheduled service: BJC, Rocky Mountain Metropolitan (Estes Park, Colorado Rockies) | 2 |
| Unknown to OurAirports (French overseas codes; no claim made) | 6 |

- Hubs checked live: US, Maine, Utah, Alaska, Wyoming, Italy, Campania, Canada. Their top arrival airports are all scheduled, so their lines do not change.
- **Augusta, ME (AUG) is listed with scheduled service by OurAirports** (Cape Air), so it is not flagged. If you know otherwise, the source data would need a reviewed override.

---

## Part F: glamping that can be booked

- The glamping guide now has a stays block with Vrbo ("Cabins & glamping stays near X · search results") and Expedia ("Lodges & hotels near X · search results") cards, using the existing builders. It is labelled as partner search results with no availability claim, plus a "How to choose a glamping stay" checklist.
- **Partner status**

  | Partner | Status |
  |---|---|
  | Vrbo, Expedia | Ready (existing builders and IDs) |
  | Hipcamp | **Not ready**: `src/lib/affiliates/hipcamp.ts` reads `HIPCAMP_AFF_ID`, which is not configured, and the adapter is marked as a placeholder link format |
  | Glamping Hub | **Not ready**: `src/lib/affiliates/glamping_hub.ts` reads `GLAMPING_HUB_AFF_ID`, also not configured |

  To enable Hipcamp or Glamping Hub: provide the approved affiliate ID and the partner's real deep-link format (network, parameter names); the cards can then be added.

---

## Coverage (Acadia pages, before = main)

| Page | Distinct targets | Partners |
|---|---|---|
| place | 22 → 22 | 15 → 15 |
| fly-and-drive | 14 → 14 | 9 → 9 |
| rv-camping | 15 → 15 | 8 → 8 |
| no-reservation | 14 → 14 | 9 → 9 |
| best-time | 15 → 14 | 9 → 9 |
| things-to-do | 12 → 12 | 8 → 8 |
| itinerary | 15 → 15 | 8 → 8 |
| glamping | 14 → 15 | 8 → 9 (+Expedia) |
| loop | 12 → 13 | 8 → 8 |
| corridor | 11 → 12 | 8 → 8 |

- No partner or non-gear link was lost; this is tested in `acadiaPages.test.ts`.
- best-time shows 4 ROCKBROS + 1 WILDGUARDER card (wildlife/photography topic) instead of 5 + a text link. Gear products are counted per partner, because C2 forbids padding.

## Screenshots

`screens/acadia-<page>-<1440|390>-<before|after>-{fold,full}.jpg`, for 10 pages × 2 widths × before/after.

They are rendered from the captured fixtures with each build's CSS. Remote photos (Wikimedia) and Viator are blocked here, so photo choice is verified in the HTML tests.

## Decisions (defaults applied)

1. Stored wrong-place photo for White Mountains. **Default:** excluded on route pages only. It needs a database replacement.
2. The FAQ answers repeat the reservation note. **Default:** unchanged (SEO/JSON-LD).
3. AUG is shown as scheduled, per OurAirports. **Default:** follow the open data.
