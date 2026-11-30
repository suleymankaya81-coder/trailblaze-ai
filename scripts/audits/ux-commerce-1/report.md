# ux-commerce-1: place-page chrome, single booking path, trusted commerce blocks

Branch `ux-commerce-1`, created from `origin/main` at 36b2929a (seo-structure-5 b1902caf is an ancestor).
Rules kept: no merge or publish, no database writes, no AI calls, no service role key. No affiliate ID, tracking
parameter, partner URL builder or disclosure wording changed, and no partner was added. No SEO behaviour changed: no
file under `src/lib/seo`, no sitemap route and none of `seoInvariants` / `linkGraph` / `legacyRedirects` changed, and
they all pass. Everything shown comes from stored facts.

## How this was checked

The sample pages could not be rendered locally with live data, because the database host is blocked in this
environment. Instead, the loader data of the live public pages was captured once (read-only GET, 2026-11-30) into
`src/test/fixtures/ux/*.json`:

| Fixture | Page | Access | Locale |
|---|---|---|---|
| dularcha | Dularcha National Park (AU) | road | en |
| fundy | Bay of Fundy (CA) | road | en |
| fundy-fr | Bay of Fundy (CA) | road | fr |
| capri | Capri and the Blue Grotto (IT) | ferry | en |
| capri-de | Capri and the Blue Grotto (IT) | ferry | de |
| auyuittuq | Auyuittuq National Park (CA) | fly-in | en |

The same fixtures are rendered with the full `DestinationPageView`:

- The "before" render uses a worktree of `origin/main`.
- The "after" render uses this branch.
- Screenshots combine each render with its own build's CSS.

The tools are in `scripts/audits/ux-commerce-1/tools/` (`grab.cjs`, `shots.cjs`, `cls.cjs`).

Limitations of the screenshots:

- Remote images (Wikimedia hero photos, Viator) are blocked here, so hero areas are blank.
- Viator frames stay in their loading state, which is exactly the state B5 changes.

---

## Part A: access-aware page chrome

**A1. Hero subtitle.**

- Before: "Trip planner: map, stays & RV rentals" on every place, Capri included.
- After: the subtitle comes from `heroSubtitle(accessKind(slug, accessType), locale)` in `src/lib/data/placeChrome.ts`:

  | Access | Subtitle |
  |---|---|
  | road | "Trip planner: map, stays & RV rentals" |
  | ferry | "Trip planner: map, ferry & stays" |
  | fly-in | "Trip planner: map, transfers & stays" |

- The text exists in en, de and fr.
- `accessKind` is built on `isFerryDestination` / `isNonRoadDestination`. These are the same functions the family
  eligibility (`families.ts`) uses, and the reviewed `destination-access.json` wins there too.
- A test checks every reviewed place against them.
- The subtitle sits in the visible H1 only; `<title>` and the description are unchanged.

**A2. "How to get there" card (boat and fly-in places).**

The weak "Getting to the island" card (two lines plus "Check access notes") is replaced by steps built only from
stored facts:

1. Fly to `<airportName> (<code>)`. Uses the stored airport.
2. Get to the departure port/point. Shown only when the stored note names one, e.g. "daily ferries from Naples" →
   "Naples". Nothing is inferred otherwise; Auyuittuq has no named point and shows no step 2.
3. Cross by boat (ferry) or arrange the final transfer (fly-in). The detail is the stored access note.

Around the steps:

- **Primary button:** the existing stored source link (`permitSourceUrl`), labelled with its host
  ("Check access info · en.wikipedia.org"). It is not called "official" when the source is Wikipedia.
- **Thin facts:** the short card has no empty step list. Combined with B3, there is no stretched dead space.
- **Viator line:** "Easiest way in: a guided boat tour · Viator" appears only on ferry places with a stored Viator
  result (`dest.activities`). It uses the stored offer URL and the same click log and redirect as offer cards.
- **Vehicles:** no car, RV, Motorhome Republic or Airport Rentals block on boat or fly-in places (unchanged rule; the
  test checks the vitrin and the absence of `#rentals`).

**A3. `ISLAND_MAINLAND_CAR_CARD` (TopShowcase.tsx), default `false`.**

- When true, the ferry card would end with one line: "After the island: car on the mainland at NAP · Airport Rentals ↗"
  linking to `airportRentalsLink()`, the existing builder.
- Partner config needed: the existing `AirportRentalsCards` refuses non-road places (`isNonRoadDestination`), so the
  existing component cannot render it as-is.
- `airportRentalsLink()` takes no pickup location, so the link opens the generic Airport Rentals search, not NAP.
- A NAP-preselected link would need a Webjet / Airport Rentals pickup-location deep-link parameter. That parameter is
  not in `webjet.ts`.

---

## Part B: answer card and above the fold

**B1. Answer card.**

- The answer text is unchanged: same sentences from `destinationShortAnswer`, same `#answer` element.
- The first sentence is bold and larger.
- Up to 4 fact chips follow: arrival airport, airport drive (road only), suggested stay, warmest month, driest month.
  A chip is omitted when its fact is missing.
- One button: "Plan & book this trip" / "Diese Reise planen & buchen" / "Planifier et réserver ce voyage", linking to
  `#trip-booking`.

**B2. Hero stat strip.** With no genuine season, the strip shows "Warmest month: August · 27 °C" and
"Driest month: July · 21 mm" (Capri), taken from the climate averages. It never says "best time". A genuine season
keeps the "Best time" chip.

**B3. Vitrin height.** The vitrin grid now uses `md:items-start`. Measured with Playwright (left card / right card, px):

| Page | 1440 before | 1440 after |
|---|---|---|
| Capri | 567 / 567 (stretched) | 388 / 732 |
| Bay of Fundy | 537 / 537 (stretched) | 489 / 702 |
| Dularcha | 567 / 567 (stretched) | 375 / 732 |

At 390 px the cards stack, so no stretching is possible.

**B4. Itinerary grid.**

- An odd last day card spans the full row on two-column grids (`oddLastSpan`).
- The fallback grid uses as many `xl` columns as days (2, 3 or 4), so no empty column is left.
- Cards in one row share the row height (grid stretch), with content stacked from the top.

**B5. Viator lazy load.** Both frames keep a reserved box with a card-shaped skeleton (`ListingSkeleton`). The frame
stays invisible until it reports `results`, so no empty white card is shown. Reserved heights equal the heights
measured on the live site.

Before (live site, Playwright run, `cls-live-before.json`):

| Frame | Viewport | First height | Final height | Jump |
|---|---|---|---|---|
| Top tour | 1440 | 120 or 420 | 585 | +165 to +465 |
| Top tour | 390 | 120 | 512–549 | +392 to +429 |
| Tours list | 1440 | 360 | 600–607 | +240 to +247 |
| Tours list | 390 | 360 | 1,754–1,798 | ≈ +1,400 |

Live CLS before:

| Page | 1440 | 390 |
|---|---|---|
| Bay of Fundy | 0.070 | 0.308 |
| Dularcha | 0.001 | 0.003 |
| Capri | 0.001 | 0.000 |

After (Playwright on the after build, `screens/metrics-after.json`):

| Frame | Viewport | Reserved | Live final height | Remaining jump |
|---|---|---|---|---|
| Top tour | 1440 | 585 | 585 | 0 px |
| Top tour | 390 | 540 | 512–549 | ≤ 28 px |
| Tours list | 1440 | 605 | 600–607 | ≤ 5 px |
| Tours list | 390 | 1,780 | 1,754–1,798 | ≤ 26 px |

Not verified: CLS on the live site after deployment. It needs a deploy, which is out of scope.

---

## Part C: one booking path

### C1. Commercial block inventory

The same components render en/de/fr. Positions are in page order. "Builder" is the existing link function; none was
changed.

| # | Block (component) | Position before → after | Partner(s) | Builder | Road | Ferry | Fly-in |
|---|---|---|---|---|---|---|---|
| 1 | Announcement bar (`AnnouncementBar`, site-wide) | header, unchanged | Motorhome Republic (Black Friday) | `motorhomeRepublicLink` | ✓ | ✓ | ✓ |
| 2 | Vehicles card (`TopShowcase › VehicleShowcase`) | vitrin left, **full size** | Airport Rentals ×2 rows + button, Motorhome Republic row | `corridorPartnerLinks().car/.motorhome` | ✓ | — | — |
| 2b | How to get there (`TopShowcase › HowToGetThere`) | vitrin left (new) | Viator (stored offer line, ferry only) | stored offer URL + `trackAndRedirect` | — | ✓ | ✓ (no Viator line) |
| 3 | Top tour (`TopShowcase › TourShowcase`, frame `?limit=1`) | vitrin right, **full size** | Viator | API-issued product URLs in frame | ✓ | ✓ | ✓ |
| 4 | Book in this order (`BookingStepsStrip`) | was external links for flights/car/RV/Vrbo → now **anchors only** (the path) | — | — | ✓ | ✓ | ✓ |
| 5 | Flight card (`TripRadar`) | after itinerary → **directly after the path, full size** (`#trip-flights`) | Aviasales | `tpLink("aviasales")` | ✓ | ✓ | ✓ |
| 6 | Vehicle strip (`RentBeforeYouGo`) | 5 photo cards → **chips** (same hrefs) | Motorhome Republic offers, Airport Rentals ×2, Aviasales | stored offer + `trackAndRedirect`; `airportRentalsLink`; `tpLink` | ✓ | — | — |
| 7 | Stays (`TopStays` + `VrboExpediaItems`) | unchanged position, **full size**, no stock photos | stored stay offers, Vrbo, Expedia | `buildVrboSearchUrl`, `buildExpediaHotelSearchUrl` | ✓ | ✓ | ✓ |
| 8 | Tours section (`ThingsToDo`: Viator frame `?skip=1`, Klook, Tiqets, Go City, GetYourGuide) | unchanged; Viator now starts at listing 2 | Viator, Klook, Tiqets, Go City, GetYourGuide | frame; `tpLink`; widget | ✓ | ✓ | ✓ |
| 9 | Before you hit the road (`TravelServices`) | unchanged | EKTA, Airalo, Radical Storage, Airport Rentals, global services | `preparationLink`, stored offers | ✓ | ✓ | ✓ |
| 10 | Trip essentials (`TripEssentials`) | unchanged position; 5 climate picks | ROCKBROS, WILDGUARDER | `gearShopLink`, `wildguarderLink` | ✓ | ✓ | ✓ |
| 11 | Booking path bar (`BookingPathNav`, new) | sticky bar ≥1024 px / bottom bar on phones | anchors only | — | ✓ (5 items) | ✓ (4) | ✓ (4) |

### C2. Each partner offer once at full size

| Duplicate (before) | Full-size instance kept | Other instances now |
|---|---|---|
| Viator ×2 (vitrin + "The moments you came for") | vitrin top listing | the tours frame starts at the 2nd listing (`?skip=1`); with only one listing it says it is shown above and links back |
| Flights ×3 (path step 1, Aviasales card in the vehicle strip, flight card below the itinerary) | flight card, moved directly under the path | path step → anchor; strip card → chip with the same `tpLink` href |
| Vehicles ×3 (vitrin, path step 2 + RV link, vehicle strip) | vitrin card | path step → anchor; strip cards → chips with the same hrefs and tracking |
| Vrbo ×2 (path step 3, stays) | stays card | path step → anchor |

Measured anchor counts (Bay of Fundy, en):

| Partner | Before | After |
|---|---|---|
| Aviasales | 3 | 2 (card + chip) |
| Airport Rentals | 7 | 6 |
| Motorhome Republic | 5 | 4 |
| Vrbo | 2 | 1 |
| In-page section anchors | 11 | 21 |

### C2 / E3. Partner link targets per page (distinct targets, before → after)

The test is `src/test/ux/placePage.test.ts`. The "before" snapshot was produced by the same collector on `origin/main`
(`src/test/fixtures/ux/partner-targets.before.json`).

| Partner | dularcha-en (road) | fundy-en (road) | capri-en (ferry) | auyuittuq-en (fly-in) | capri-de (ferry) | fundy-fr (road) |
|---|---|---|---|---|---|---|
| ROCKBROS (Awin) | 4 → 5 | 4 → 5 | 4 → 5 | 4 → 5 | 4 → 5 | 4 → 5 |
| WILDGUARDER (Awin) | 1 → 1 | 1 → 1 | 1 → 1 | 1 → 1 | 1 → 1 | 1 → 1 |
| Viator frames | 1 → 1 | 1 → 1 | 1 → 1 | 1 → 1 | 1 → 1 | 1 → 1 |
| viator.com (stored offer) | 0 → 0 | 0 → 0 | 0 → 1 | 0 → 0 | 0 → 1 | 0 → 0 |
| Aviasales | 1 → 1 | 1 → 1 | 1 → 1 | 1 → 1 | 1 → 1 | 1 → 1 |
| Airport Rentals | 1 → 1 | 1 → 1 | 1 → 1 | 1 → 1 | 1 → 1 | 1 → 1 |
| Motorhome Republic | 2 → 2 | 2 → 2 | 1 → 1 | 1 → 1 | 1 → 1 | 2 → 2 |
| Vrbo | 1 → 1 | 1 → 1 | 1 → 1 | 1 → 1 | 1 → 1 | 1 → 1 |
| Expedia | 1 → 1 | 1 → 1 | 1 → 1 | 1 → 1 | 1 → 1 | 1 → 1 |
| Klook | 1 → 1 | 1 → 1 | 1 → 1 | 1 → 1 | 1 → 1 | 1 → 1 |
| Tiqets | 1 → 1 | 1 → 1 | 1 → 1 | 1 → 1 | 1 → 1 | 1 → 1 |
| Airalo | 1 → 1 | 1 → 1 | 1 → 1 | 1 → 1 | 1 → 1 | 1 → 1 |
| EKTA | 1 → 1 | 1 → 1 | 1 → 1 | 1 → 1 | 1 → 1 | 1 → 1 |
| Radical Storage | 1 → 1 | 1 → 1 | 1 → 1 | 1 → 1 | 1 → 1 | 1 → 1 |
| nps.gov (stored park-pass service) | 1 → 1 | 1 → 1 | 1 → 1 | 1 → 1 | 1 → 1 | 1 → 1 |
| **Total** | **18 → 19** | **18 → 19** | **17 → 19** | **17 → 18** | **17 → 19** | **18 → 19** |

Notes:

- No target was lost on any page.
- The ROCKBROS product links that differ are the rule-based picks (D4). The test counts gear picks, not specific
  products.
- Where the binocular is displaced from the five cards, it stays as a text link.

**C3. Single booking path.** `BookingPathNav` replaces the old top jump bar.

- **Desktop (≥ 1024 px):** a compact sticky bar, "Book in this order: Flights · Car/RV · Stays · Tours · Gear". Car/RV
  appears on road places only.
- **Phones and tablets:** a fixed bottom bar with the same items.
  - Each item is 48 px high (55 px when French labels wrap); measured.
  - It slides away while an input, textarea or select has focus.
  - It slides away while the footer is in view (IntersectionObserver), so it never covers the footer or the final
    call to action.
  - The page gets bottom padding (`.has-booking-path`).
- **Weight:** the bar and its data are 1.1 KB + 0.3 KB gzip (minified, measured). No new dependency.

**C4. Analytics.** The site already runs GA4 (`src/lib/analytics.ts`, `trackEvent`).

- Every booking-path click sends one `booking_path_click` with `{ block, partner }`. Blocks are `nav:*`, `steps:*` and
  `answer:plan-and-book`.
- Without gtag nothing is sent and nothing is created (tested).

---

## Part D: trust and relevance

**D1. Fallback tour/ticket photos.**

- Source of the stock images: `TravelpayoutsCards.Card/TourCard` called `servicePhoto("tour" | "attraction", slug)`,
  shared pools in `src/data/servicePhotos.json`. That is where the bridge photo on Capri came from.
- Now `tourFallbackPhoto()` uses only the place's own stored activity photos (Klook = 1st, Tiqets = 2nd, Go City =
  3rd). Otherwise the card is a clean text card with the partner name and price label.
- Test `src/test/ux/fallbackPhotos.test.ts` runs over every place in `destination-geo.json`:
  - no stock-pool image is used;
  - no fallback image is shared across countries.
- One reviewed exception: the Horseshoe Falls photo, shared by `niagara-falls` (US) and `niagara-falls-ontario` (CA).
  It is the same border landmark, not a generic image.

**D2. Stay photos.**

- Source: `VrboSearchWidget` always used `CABINS[0]` (Monongahela NF cabin) and `HOTELS[1]` (a branded Hampton Inn in
  Gatlinburg) on every page. Stored stay offers used the shared "acadia" tent/RV-park set.
- Pixelation: not reproduced in Chromium at 1440 or 390 px. The files are clean, non-progressive 1280 px JPEGs of
  213–545 KB, shown at 289–361 px (3.5–4.4× downscale).
- The same pool also held two postcard scans: Tichnor Brothers' "Dawson's Cabins" and John Margolies' TIF-derived
  "Carriage Motel". These show a halftone mosaic when scaled.
- No place-specific stay photos are stored, so all stay cards now render without a photo, with a fixed 96 px
  icon + brand band. Card height is stable, and none of these images can appear.

**D3. One price format.** `formatPrice()` in `src/lib/format/price.ts`:

| Case | en | de | fr |
|---|---|---|---|
| Estimate | Est. from US$45 / day | Geschätzt ab 45 US$ / Tag | Estimation dès 45 US$ / jour |
| Partner API price (Viator frame, Aviasales fare) | From €1,234 / From US$… | Ab … | Dès … |
| Unknown | Check for price | Preis prüfen | Voir le prix |

- **Stay total:** "about US$240 for 2 nights", only from a stored nightly price and a stored night count. No stored
  night-count field exists today, so it is implemented and tested but never shown.
- **Stored offer prices:** these are not live partner quotes, so they use the estimate wording.
- **Canada:** reviewed CAD averages converted to USD, e.g. "Est. from US$36 / day".
- **UK:** "Check for price" (no benchmark).
- **Translations:** de/fr phrase tables were migrated deterministically by `scripts/i18n/migrate_price_phrases.py`, with
  a unit test. Patterns translate the English label to exactly the formatter's German/French output (tested).
- **Tests:** en/de/fr × AU, CA, IT, US, in `src/lib/format/price.test.ts`.

**D4. Climate gear picker.** `pickClimateGear()` in `src/lib/data/climateGear.ts` is deterministic, and each band is
tested:

| Band | Rule | Picks |
|---|---|---|
| warm | warmest-month high ≥ 24 °C and no month with a low ≤ 0 °C | UPF50+ sun cap, 2 L hydration pack, (light shirt) |
| wet | any month > 150 mm | waterproof rain jacket, 2 L dry bag |
| cold | coldest-month low ≤ 0 °C | thermal base layer, (gloves) |
| boat | ferry access | 2 L dry bag, (motion-sickness aid) |

How the five picks are filled:

- Remaining slots are filled with the place's current generic picks (four ROCKBROS products, then the WILDGUARDER
  binocular).
- If the binocular does not make the five, it stays as a text link, so partner coverage does not drop.
- Each rule pick shows a reason line with numbers from the climate data: "Warm climate: highs around 28 °C", "Wet
  months: up to 210 mm of rain", "Cold nights: lows down to −9 °C".

Catalog:

- Two existing Gear Shop catalog products were added to the small trip-essentials selection: the sun cap and the rain
  jacket. They keep their stored images and the same `gearShopLink` Awin builder, with de/fr phrases.
- **Missing categories** (fallback used): light shirt, warm gloves, motion-sickness aid.

Results on the sample pages:

- Dularcha (warm and wet) no longer gets the thermal neck gaiter.
- Capri (boat) gets the dry bag.
- Auyuittuq (cold) gets the thermal layer.

**D5. Disclosure.**

- Place pages had no disclosure line; only a footer link existed, and on phones it was collapsed.
- `AffiliateNote` shows the existing sentence from the affiliate-disclosure page, unchanged: "WildParkRoutes may earn
  a commission when you book or purchase through links on this site, at no extra cost to you."
- It appears at 14 px in `foreground/80`, with the "Affiliate Disclosure" link, in two places:
  - in the answer card, directly above the first partner block (the vitrin);
  - in the footer for every page.
- A test checks the wording against the disclosure page.

---

## Part E: verification

| Check | Result |
|---|---|
| Typecheck (`tsc --noEmit`) | 0 errors |
| Vitest | 651 passed, 1 skipped, 0 failed (107 files), incl. `seoInvariants`, `linkGraph`, `legacyRedirects`, sitemap and `familyConsumers`, all unchanged |
| Python tests | `scripts/content-pipeline` 129 OK, `oceania` OK, `rest-europe` OK, `scripts/i18n` 2 OK |
| Production build | OK |

JS size versus current main (gzip):

| | Total | Index chunk |
|---|---|---|
| main | 1,006,840 | 466,035 |
| ux-commerce-1 | 1,013,993 | 472,587 |
| Change | **+7.2 KB** | **+6.6 KB** |

Both are within the +10 KB limit. A first build put the index chunk at +10.3 KB because shared guide components
imported page-only modules; splitting `ListingSkeleton`, `bookingPath` and `oddLastSpan` into small modules fixed it.

**Screenshots (E2):** `scripts/audits/ux-commerce-1/screens/`, `<page>-<1440|390>-<before|after>-{fold,full}.jpg`.

- Pages: dularcha-en, fundy-en, capri-en, auyuittuq-en (fly-in), capri-de (German), fundy-fr (French).
- Viewports: 1440 and 390 px.
- They are rendered from the captured fixtures, because live data is not reachable from this environment.
- Layout metrics are in `screens/metrics-{before,after}.json`.

## Decisions still open (defaults applied)

1. `ISLAND_MAINLAND_CAR_CARD` stays **false**. Turning it on needs a pickup-location deep link from Webjet / Airport
   Rentals (see A3).
2. The "Car Rental · Airport Rentals" row in "Before you hit the road" still shows on boat and fly-in places. This is
   unchanged; there it is the only Airport Rentals link, so removing it would lower coverage. **Default: keep.**
3. Gear categories without a catalog product (light shirt, warm gloves, motion-sickness aid) use generic picks until
   products are approved.

---

## Part F: every other page family

### How this was checked

Loader data of 33 live public pages was captured once (read-only GET, 2026-11-30) into
`src/test/fixtures/ux/families/`. Lists longer than 40 items were trimmed.

| Family | Samples | Notes |
|---|---|---|
| fly-and-drive | en, de | |
| no-reservation | en, de | plus Capri (ferry) en/de and Auyuittuq (fly-in) en |
| rv-camping | en, de | |
| road-trip loop | en, de | |
| corridor | en, de | |
| country best-time | en, de, fr | |
| region best-time | en | |
| place guides | best-time, things-to-do, glamping, itinerary | en only; guides exist in English only |
| country hub | en, de, fr | |
| region hub | en | |
| A–Z lists | fly-and-drive (en, de), rv-camping, no-reservation, road-trips, corridors, trip-guides | |
| trip-builder | en | sanity render only |

How the pages were rendered and compared:

- Each route's own page component is rendered with a router mock (`src/test/ux/family*.ts`).
- The "before" render is the same fixtures on `origin/main`.
- Partner targets are collected with the same collector as Part C.
- The checklist scan is `tools/audit_families.py`; results are in `families/audit-{before,after}.json`.
- Screenshots: `families/screens/<page>-<1440|390>-<before|after>-fold.jpg`, plus full pages for 11
  representative pages.
- Remote images and Viator frames cannot load here, so frames show their loading state.

### Checklist × family

Legend: ok = already held · fixed = fixed in this round · n/a = no such block · needs data/decision = see below.

| # | Rule | fly-and-drive | no-reservation (road / ferry / fly-in) | rv-camping | road-trip loops | corridors | area best-time | place guides | country/region hubs | A–Z / lists | trip-builder |
|---|---|---|---|---|---|---|---|---|---|---|---|
| 1 | Hero wording matches access + rendered blocks | ok | ok | ok (RV block always renders now) | ok | ok | n/a | ok | n/a | n/a | n/a |
| 2 | One full-size block per partner; duplicates as chips | ok (booking strip = chips) | ok | ok | ok | ok | n/a | ok | n/a | n/a | n/a |
| 3 | No empty cards; frames reserve height + skeleton | ok | ok | ok | ok | **fixed** (corridor frame) | n/a | ok | n/a | n/a | n/a |
| 4 | No shared stock images; stable photoless cards | **fixed** | **fixed** | **fixed** | **fixed** | **fixed** | ok | **fixed** | ok | ok | ok |
| 5 | One price format with currency | **fixed** | **fixed** | **fixed** | **fixed** | **fixed** | ok | **fixed** (except stored SEO text, see below) | ok | ok | ok |
| 6 | Climate gear picks where gear + climate exist | **fixed** | **fixed** | **fixed** | n/a (multi-stop, no single climate: generic picks) | n/a (same) | n/a | **fixed** | n/a | n/a | n/a |
| 7 | Disclosure near first partner block + footer | **fixed** | **fixed** | **fixed** | **fixed** | **fixed** | footer (no partner block) | **fixed** | footer | footer | footer |
| 8 | Sticky booking path only where bookable, never over footer | ok (top quick nav, no bottom bar) | ok | ok | ok | ok | ok (none) | ok | ok (none) | ok (none) | ok (none) |
| 9 | No orphan card in day grids | **fixed** (`DailyRoutes`) | **fixed** | **fixed** | ok | ok | n/a | ok | n/a | n/a | n/a |
| 10 | Answer-first lead before commerce | ok | ok | ok | ok | ok | ok | ok | ok | ok (trip-guides: hero intro, no partner block) | n/a |
| 11 | Access-aware wording on ferry/fly-in | n/a (non-road excluded, tested) | **fixed** (car cards) | n/a (non-road excluded, tested) | ok | ok | n/a | ok | n/a | n/a | n/a |

### What was fixed

**Stock photos (rule 4).** The shared pools put the same sedan, SUV, plane, RV, hotel, cabin, RV-park and tent images
on every page. These cards are now photoless with a fixed-height `PhotoBand` (icon + brand, ui-kit). Only a place's
own activity photos remain.

Affected components:

- `PartnerPhotoCard`, `AirportRentalsCards`, `TravelpayoutsCards`, `HarvestHostsCard`
- `CorridorBookings` (it also used a stock thumbnail as a fallback)
- `FlyDriveSections` step cards
- RV-camping cards
- Guide offer cards: the loader no longer picks stay/rental pool photos, and the component keeps only the place's
  activity photos, including for cached loader data.

The homepage is not in this family list and is unchanged.

Stock images per page went from 2–7 to 0 on every commerce family.

**Prices (rule 5).** `formatStoredPrice()` converts stored display prices to the shared format, e.g. "$245/day" →
"Est. from US$245 / day". It is used for RV-camping offers, guide offer cards and the guide "Daily budget" fact
("about US$150 / person (est.)").

- Corridor, loop and fly-and-drive estimates now use the place's country, so Canada uses its averages and the UK shows
  "Check for price".
- Bare "$" amounts went from 2–5 per page to 0.
- One exception, needs an SEO decision: the itinerary guide keeps "$150" twice. Both come from stored SEO text, the
  guide's intro sentence and the FAQ answer `landingFaqs`, which FAQPage JSON-LD mirrors. Changing them would change
  SEO output, so they were left as they are.

**Disclosure (rule 7).**

- `AnswerLead` takes a `disclosure` flag. The five slug families and place guides show the existing sentence directly
  under the answer, above the first partner block.
- The footer line covers every page.
- de pages show the German sentence.

**Corridor tour frame (rule 3).** It now reserves 650 px (its old fixed start height) and shows the
`ListingSkeleton`. The frame stays invisible until it has content or reports its height.

**Day grids (rule 9).** In `DailyRoutes`, an odd last day spans the row. The fly-and-drive, no-reservation and
rv-camping samples (3 days) had an empty column before.

**Climate gear (rule 6).** Fly-and-drive, no-reservation, rv-camping and place guides now pass the stored `climate`
and the access kind to `TripEssentials`. The picks follow `pickClimateGear`; a place without a band keeps the generic
picks.

**Boat / fly-in places (rule 11).**

- Before: the no-reservation pages for Capri and Auyuittuq showed "Standard car at NAP — pick up at the airport and
  drive straight to Capri" plus an SUV card.
- Now the same access decision as the families (`accessKind`) removes both cards.
- The same Airport Rentals link stays as one chip: "Car rental at NAP: for mainland travel only, not the crossing".
  It is translated into German and French, so coverage stays the same.
- A test runs over every stored place and confirms fly-and-drive and rv-camping never exist for a ferry or fly-in
  place.

### Partner link targets per family (distinct targets, before → after)

| Page | Partner targets | Stock images | Bare $ | Disclosure above first partner |
|---|---|---|---|---|
| az-corridors-en | 1 → 1 | 0 → 0 | 0 → 0 | no → yes |
| az-fly-drive-de | 1 → 1 | 0 → 0 | 0 → 0 | no → yes |
| az-fly-drive-en | 1 → 1 | 0 → 0 | 0 → 0 | no → yes |
| az-guides-en | 1 → 1 | 0 → 0 | 0 → 0 | no → yes |
| az-loops-en | 1 → 1 | 0 → 0 | 0 → 0 | no → yes |
| az-nores-en | 1 → 1 | 0 → 0 | 0 → 0 | no → yes |
| az-rv-en | 1 → 1 | 0 → 0 | 0 → 0 | no → yes |
| besttime-country-de | 1 → 1 | 0 → 0 | 0 → 0 | no → yes |
| besttime-country-en | 1 → 1 | 0 → 0 | 0 → 0 | no → yes |
| besttime-country-fr | 1 → 1 | 0 → 0 | 0 → 0 | no → yes |
| besttime-region-en | 1 → 1 | 0 → 0 | 0 → 0 | no → yes |
| corridor-de | 11 → 11 | 4 → 0 | 0 → 0 | no → yes |
| corridor-en | 11 → 11 | 4 → 0 | 3 → 0 | no → yes |
| fly-drive-de | 14 → 14 | 6 → 0 | 4 → 0 | no → yes |
| fly-drive-en | 14 → 14 | 6 → 0 | 4 → 0 | no → yes |
| guide-besttime-en | 14 → 15 | 5 → 0 | 3 → 0 | no → yes |
| guide-glamping-en | 13 → 14 | 5 → 0 | 3 → 0 | no → yes |
| guide-itinerary-en | 14 → 15 | 7 → 0 | 5 → 2 | no → yes |
| guide-todo-en | 11 → 12 | 2 → 0 | 3 → 0 | no → yes |
| hub-country-de | 1 → 1 | 0 → 0 | 0 → 0 | no → yes |
| hub-country-en | 1 → 1 | 0 → 0 | 0 → 0 | no → yes |
| hub-country-fr | 1 → 1 | 0 → 0 | 0 → 0 | no → yes |
| hub-region-en | 1 → 1 | 0 → 0 | 0 → 0 | no → yes |
| loop-de | 12 → 12 | 4 → 0 | 0 → 0 | no → yes |
| loop-en | 12 → 12 | 4 → 0 | 3 → 0 | no → yes |
| no-res-de | 14 → 14 | 6 → 0 | 4 → 0 | no → yes |
| no-res-en | 14 → 14 | 6 → 0 | 4 → 0 | no → yes |
| no-res-ferry-de | 13 → 14 | 6 → 0 | 4 → 0 | no → yes |
| no-res-ferry-en | 13 → 14 | 6 → 0 | 4 → 0 | no → yes |
| no-res-flyin-en | 13 → 14 | 6 → 0 | 4 → 0 | no → yes |
| rv-camping-de | 14 → 15 | 7 → 0 | 2 → 0 | no → yes |
| rv-camping-en | 14 → 15 | 7 → 0 | 4 → 0 | no → yes |
| trip-builder-en | 7 → 7 | 0 → 0 | 0 → 0 | no → no (noindex; footer line only) |

How to read this table:

- The 1-target pages are hubs and lists; their only partner link is the site-wide Black Friday announcement bar.
- No target was lost anywhere. A few pages show one changed ROCKBROS product link: the climate picker swaps which
  product is shown, never how many.
- The before "Bare $" column also counts the old "$45/day" estimate style.
- "Disclosure" before means no line existed. Pages without partner blocks now have the footer line.

### Verification (Part F)

| Check | Result |
|---|---|
| Typecheck | 0 errors |
| Vitest | 704 passed, 2 skipped, 0 failed; `seoInvariants`, `linkGraph`, `legacyRedirects` and sitemap tests unchanged and green |
| Python tests | content-pipeline, oceania, rest-europe, i18n: OK |
| Production build | OK |

No file under `src/lib/seo` and no link builder or affiliate ID changed.

JS versus main (gzip):

| | Change | Limit |
|---|---|---|
| Total | **+7.2 KB** (1,006,840 → 1,014,045) | +10 KB |
| Index chunk | **+6.6 KB** (466,035 → 472,639) | +10 KB |

### Not verifiable here

- Live CLS of the corridor frame after deployment.
- Guide pages outside the US (the indexable guide list contains US places only).
- French slug families: they do not exist; French has directories, best-time pages and place pages only.

### Decisions still open (defaults applied)

1. Itinerary guide "$150" in the stored intro and FAQ (FAQPage JSON-LD). **Default: unchanged.** It needs an SEO
   change plus a content regeneration.
2. Airport Rentals on boat/fly-in no-reservation pages. **Default: kept as one "mainland travel only" chip**, the same
   choice as the place-page prep row. Removing it would lower link coverage.
