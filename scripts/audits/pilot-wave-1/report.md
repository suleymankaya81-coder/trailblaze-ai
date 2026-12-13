# pilot-wave-1 — generalizing the Yellowstone "trust pilot" template to wave 1

Branch: `pilot-wave-1`. Draft PR #40, not merged.

**Update (pilot-wave-1-fix, same PR): see the addendum at the bottom of this file.** It supersedes this
report's section 3 (the EN-only titles/descriptions/FAQ list below used "Fly into" wording and assumed
every pilot park has car+RV rental, in-park lodges and an entrance fee — none of that was actually true
for most wave-1 parks). Sections 1, 2, 4 and 5 below are unaffected and still accurate.

## 1. Hardcoded Yellowstone values found (STEP 1 audit) and how each was generalized

Read `src/lib/data/placePilot.ts`, `isTrustPilot`/`PLACE_TRUST_PILOT` consumers
(`DestinationPageView.tsx`, `TopShowcase.tsx`, `InsideThePark.tsx`,
`OfficialInformation.tsx`, `HarvestHostsCard.tsx`, `BookingPath.tsx`,
`BookingStepsStrip.tsx`, `ParkFacts.tsx`, `destinationJsonLd.ts`), commits
`6bba0d1` (sourced fees/campgrounds/lodging, cost box, Harvest Hosts
membership wording) and `3ebf4d1` (vehicle-first card, no gear block, fewer
stay cards, compact official blocks, photo strip, two new FAQ answers,
airport/RV search title), `park-facts/yellowstone.json`, `destinationAnswers.ts`.

**Finding: almost the entire pilot mechanism was already generic.** Every
behavior gated by `isTrustPilot(dest.slug)` — the vehicle-first top card,
hidden stay partners (`PILOT_HIDDEN_STAY_PARTNERS = ["harvest_hosts",
"campspot", "roverpass"]`), compact `InsideThePark`, no gear block, Harvest
Hosts membership wording, cost-box rules, campgrounds-top-3-then-`<details>`
truncation, and the photo strip — reads only real per-place data
(`dest.parkFacts`, `dest.stays`, `dest.tripDurationDays`, `dest.travelPlan`).
None of that needed to change for wave 1: it already works for any park with
a `park-facts/<slug>.json` file.

Exactly two things were Yellowstone-specific prose, and both are fixed:

| Hardcoded value | Where | Generalized to |
|---|---|---|
| `PLACE_SEARCH_TEXT` — a hand-written `{title, description}` map keyed by `"yellowstone"` only, with the literal strings "Yellowstone Trip Planner: BZN Airport, Car & RV, Map" etc. | `placePilot.ts` | Removed. Replaced by `pilotSearchText(slug, input, locale)`, which builds the title/description from `input: PilotSearchTextInput` (`parkName`, `airportIata`, `airportName`, `hasRvData`) via `fitText()` over 3 candidate strings (30–60 / 70–160 chars), and returns `null` unless the park has a resolved airport. "& RV" is appended only when `hasRvData` is true. |
| Two hand-written FAQ paragraphs appended to Yellowstone's entry in `destinationAnswers.ts` by `3ebf4d1`: an airport-fly-in answer naming "BZN"/"1 h 56 min", and an RV-camping answer naming "Lewis Lake"/"Fishing Bridge"/"25 ft"/"95 ft" campground figures. | `destinationAnswers.ts` | Removed (Yellowstone now has only its original 3 editorial Q&As, matching Grand Canyon/Moab's shape). Replaced by `pilotGeneratedFaqs()` in the new `src/lib/data/pilotFaqs.ts`, which builds up to 3 FAQs per park purely from data: an entry-rule answer from `access-rules.json` (via `rowForSlug`), an airport answer from `airport-park.json` (via the new `formatDriveBand()` export), and a fee answer from `park-facts/<slug>.json` (`feesOneLine`). A FAQ is omitted outright when its data is missing — nothing is ever invented. |

No other Yellowstone-specific strings, slugs, airport codes, fees, campground
names or FAQ text were found hardcoded anywhere in the pilot path.

## 2. Gate table (STEP 3)

Gate criteria, each computed offline from committed data, never guessed:
(a) a row in `airport-park.json`, (b) a row in `access-rules.json`, (c)
sourced fee data (`park-facts/<slug>.json` → `fees.entries` non-empty), (d)
at least one sourced campground (`campgrounds.length > 0`), (e) at least one
official photo available (`official_media_public`, read through
`getOfficialPlace`).

| park | airport | access rule | fees source | campgrounds | photos | in pilot? |
|---|---|---|---|---|---|---|
| yellowstone | BZN, 116 min | Not required | nps.gov/yell/planyourvisit/fees.htm | 12 | unverified | **yes** |
| yosemite | FAT, 150 min | Not required | nps.gov/yose/planyourvisit/fees.htm | 13 | unverified | **yes** |
| zion | SGU, 71 min | Not required | nps.gov/zion/planyourvisit/fees.htm | 3 | unverified | **yes** |
| grand-canyon | FLG, 111 min | Not required | nps.gov/grca/planyourvisit/fees.htm | 3 | unverified | **yes** |
| glacier | FCA, 42 min | conflicting NPS pages (both quotes shown) | nps.gov/glac/planyourvisit/fees.htm | 8 | unverified | **yes** |
| acadia | BHB, 17 min | Not required | nps.gov/acad/planyourvisit/fees.htm | 4 | unverified | **yes** |
| rocky-mountain | DEN, 102 min | Timed entry reservation | nps.gov/romo/planyourvisit/fees.htm | 5 | unverified | **yes** |
| grand-teton | JAC, 30 min | Not required | nps.gov/grte/planyourvisit/fees.htm | 7 | unverified | **yes** |
| arches-national-park | CNY, 44 min | Not required | nps.gov/arch/planyourvisit/fees.htm | 1 | unverified | **yes** |
| great-smoky-mountains | TYS, 87 min | Parking tag | nps.gov/grsm/planyourvisit/fees.htm | 10 | unverified | **yes** |

**Every wave-1 candidate passes (a)–(d) cleanly** — none were held out or
filled by guessing.

**Criterion (e), "at least one official photo available," could not be
verified from this sandbox for any of the 10 parks, Yellowstone included.**
Photos come only from the live Supabase table `official_media_public`
(read through `getOfficialPlace`/`officialPlace.server.ts`); this sandbox's
network policy blocks the live Supabase host outright (confirmed via a
direct `curl`: `CONNECT tunnel failed, response 403`, a do-not-retry policy
block per `/root/.ccr/README.md`). This is not new to this task —
`scripts/audits/official-ui-1/report.md`'s own "Next steps" already listed
"run `getOfficialPlace` for all 61 parks" as a still-open TODO, meaning no
one has ever verified this table's coverage from this sandbox, not even for
Yellowstone.

Decision made under this constraint: the gate treats (e) as `"unverified"`,
a distinct value from `false`, and only an explicit `false` blocks a park
(see `pilotGateStatus`/`pilotGateStatusFromFiles` in `src/lib/data/pilotGate.ts`).
`"unverified"` does not hold a park out of the pilot, because the page
already degrades gracefully with zero official photos — exactly like
hundreds of other non-pilot US park pages today — so there is nothing
park-specific to invent or guess here; the gate still fails a park outright
on any of (a)–(d). This is flagged here, in `pilotGate.ts`'s own comments,
and in `placePilot.ts`, rather than silently assumed.

Wave 2 and wave 3 are empty, documented placeholders
(`PLACE_TRUST_PILOT_WAVE2`, `PLACE_TRUST_PILOT_WAVE3` in `placePilot.ts`)
and are not enabled.

`src/test/pilotGate.test.ts` enforces that every park in `PLACE_TRUST_PILOT`
passes the gate (`pilotGateStatusFromFiles(...).passes === true`,
`missing === []`), plus unit tests of the gate's pure logic.

## 3. Final title, description and FAQ questions for all 10 pilot parks

| park | title (chars) | description (chars) |
|---|---|---|
| Yellowstone | "Yellowstone Trip Planner: BZN Airport, Car & RV, Map" (52) | "Fly into Bozeman Yellowstone International Airport (BZN) for Yellowstone: route map, car and RV rental, park campgrounds, in-park lodges and entrance fees." (155) |
| Yosemite | "Yosemite Trip Planner: FAT Airport, Car & RV, Map" (49) | "Fly into Fresno Yosemite International Airport (FAT) for Yosemite: route map, car and RV rental, park campgrounds, in-park lodges and entrance fees." (148) |
| Zion | "Zion Trip Planner: SGU Airport, Car & RV, Map" (45) | "Fly into St. George Regional Airport (SGU) for Zion: route map, car and RV rental, park campgrounds, in-park lodges and entrance fees." (134) |
| Grand Canyon | "Grand Canyon Trip Planner: FLG Airport, Car & RV, Map" (53) | "Fly into Flagstaff Pulliam Airport (FLG) for Grand Canyon: route map, car and RV rental, park campgrounds, in-park lodges and entrance fees." (140) |
| Glacier | "Glacier Trip Planner: FCA Airport, Car & RV, Map" (48) | "Fly into Glacier Park International Airport (FCA) for Glacier: route map, car and RV rental, park campgrounds, in-park lodges and entrance fees." (144) |
| Acadia | "Acadia Trip Planner: BHB Airport, Car & RV, Map" (47) | "Fly into Hancock County–Bar Harbor Airport (BHB) for Acadia: route map, car and RV rental, park campgrounds, in-park lodges and entrance fees." (142) |
| Rocky Mountain | "Rocky Mountain Trip Planner: DEN Airport, Car & RV, Map" (55) | "Fly into Denver International Airport (DEN) for Rocky Mountain: route map, car and RV rental, park campgrounds, in-park lodges and entrance fees." (145) |
| Grand Teton | "Grand Teton Trip Planner: JAC Airport, Car & RV, Map" (52) | "Fly into Jackson Hole Airport (JAC) for Grand Teton: route map, car and RV rental, park campgrounds, in-park lodges and entrance fees." (134) |
| Arches | "Arches Trip Planner: CNY Airport, Car, Map" (42) | "Fly into Canyonlands Regional Airport (CNY) for Arches: route map, car rental, park campgrounds, in-park lodges and entrance fees." (130) |
| Great Smoky Mountains | "Great Smoky Mountains Trip Planner: TYS Airport, Car, Map" (57) | "Fly into McGhee Tyson Airport (Knoxville) (TYS) for Great Smoky Mountains: route map, car rental, park campgrounds, in-park lodges and entrance fees." (149) |

All 10 titles are ≤ 60 chars, all descriptions are 70–160 chars, and all 20
strings are unique (every candidate includes the park's own name).
"& RV" is correctly omitted for Arches and Great Smoky Mountains — the only
two wave-1 parks with zero campgrounds carrying a sourced `rv_limit`
(0 of 1, and 0 of 10, respectively) — and included for every other park.

FAQ questions shown (same 3-question shape for every pilot park, each
omitted individually if its data is missing — none were missing for wave 1):

- "Do I need a reservation to enter {Park}?"
- "Which airport should I fly into for {Park}?"
- "What does it cost to enter {Park}?"

Yellowstone's original 3 editorial Q&As (duration, sights, "Do I need a
reservation to enter Yellowstone?") remain in `destinationAnswers.ts`
unchanged and are shown in addition to the 3 generated FAQs above (the
pre-existing editorial-answer mechanism for Yellowstone/Grand
Canyon/Moab was left untouched — out of this task's scope).

**Known, accepted gap:** no phrase-table entries exist yet for any of these
freshly generated strings, so `/de` and `/fr` pilot pages show the English
title/description/FAQ text via the existing `tp()` silent-fallback
mechanism, for all 10 parks including Yellowstone (a small regression vs.
Yellowstone's previous hand-translated DE/FR search text specifically).
Hand-translating ~40 new strings (2 fields × 10 parks × 2 locales) was
judged out of scope for this task; this matches the sitewide convention of
flagging — rather than silently absorbing — existing phrase-fallback gaps
(e.g. the pre-existing `/de/no-reservation` gap documented earlier).

## 4. Rollback

- **Remove one park**: delete its slug from the `PLACE_TRUST_PILOT` array in
  `src/lib/data/placePilot.ts`.
- **Remove the whole pilot**: set `PLACE_TRUST_PILOT` to `[]` in the same
  file.

Either change takes effect immediately with no other edits — every
consumer reads only `isTrustPilot()`/`PLACE_TRUST_PILOT`.

## 5. Bundle delta

Measured by building production (`vite build --mode production`) once on
`origin/main` (`d7d79ba9`, this branch's own merge-base) and once on this
branch, then summing gzip size of every `.output/public/assets/*.js` file:

- Before: 1,053,694 bytes gzip
- After: 1,054,245 bytes gzip
- **Delta: +551 bytes gzip** — well within the +10 KB budget.

No raw `airport-park.json`, `access-rules.json` or `park-facts/*.json`
content leaked into the client bundle (checked for distinctive field names
like `rv_limit`, `conflictRules`, `season_year`; the few hits that exist in
`index-*.js`/`de.no-reservation.index-*.js` are property names used by the
pre-existing `/de/no-reservation` access-rules table UI from the de-asset-1
task, confirmed identical in the before and after builds — nothing new).
All new JSON-file reads in this change go through `pilotFacts.server.ts`,
which is imported only by `destinations.functions.ts` (same no-DB,
server-only pattern as `parkFacts.server.ts`).

## Verification run

- `npx tsc --noEmit` — clean.
- `npx vitest run` (default TZ) — 134 passed, 5 skipped.
- `TZ=UTC npx vitest run` — 134 passed, 5 skipped.
- `TZ=Europe/Istanbul npx vitest run` — 134 passed, 5 skipped.
- `seoInvariants.test.ts`, `linkGraph.test.ts`, `legacyRedirects.test.ts` — all pass.
- No change to `families.ts` eligibility, sitemap, redirects, or any
  non-pilot place page; no new indexable URL was created.
- `src/test/traveler/acadiaPages.test.ts`'s partner-link-coverage snapshot
  for `acadia-place` was updated (`acadia-targets.before.json`): 5 partner
  links (Harvest Hosts, WILDGUARDER binocular, Campspot, RoverPass, 5 ROCKBROS
  gear products) are now intentionally absent on Acadia's place page, the
  same `PILOT_HIDDEN_STAY_PARTNERS`/no-gear-block behavior Yellowstone
  already exhibits, now correctly triggered for Acadia as a wave-1 park for
  the first time.

---

# Addendum: pilot-wave-1-fix (same PR #40)

The first draft above generated the same shape of title/description/FAQ for every pilot park regardless
of what that park's own data and page actually have. Two concrete bugs this fix removes:

- **Every park's description claimed "in-park lodges," but only Yellowstone has sourced lodging data.**
  The other 9 wave-1 parks' `park-facts/<slug>.json` has no `lodging` block at all (confirmed by reading
  every file directly), so their place pages never render `InsideThePark.tsx`'s lodging line — the old
  description was naming content the page does not show.
- **Every park's description/FAQ claimed an "entrance fee," but Great Smoky Mountains charges no
  per-vehicle entrance fee** — its access rule's own `rule_type` is `parking_tag`, and its park-facts fee
  rows are themselves labelled "Parking tag (daily/weekly/annual)," not an entrance fee. The old fee FAQ
  and description wording would have told a Smokies visitor an entrance fee applies when NPS's own data
  says the opposite.

## 1. Per-part data source (what backs each clause, and what drops it)

| Part | Backing field | Rendered-on-page check | Dropped when |
|---|---|---|---|
| "Nearest airport: {name} ({IATA})" | `airport-park.json` row (`PilotFactsBundle.airport`) | n/a (required to build anything) | No row → `pilotSearchText` returns `null` entirely (unchanged from pilot-wave-1) |
| "car rental" | `vehicleBlocks(slug, accessType).car` (`placeChrome.ts`) — the exact function `TopShowcase.tsx`'s vehicle-decision card renders from | Only true for road-access parks with a car partner link | Non-road access, or no car partner link |
| "RV" / "car and RV rental" | `vehicleBlocks(slug, accessType).rv` **and** `hasSourcedRvData(parkFacts)` (a campground with a sourced `rv_limit` fact) | Vehicle card must show the RV option *and* park-facts must source an RV/campground-length fact | Arches (0/1 campgrounds sourced) and Great Smoky Mountains (0/10) — both correctly drop "RV" |
| "park campgrounds" | `parkFacts.campgrounds.length > 0` | n/a — gate already requires ≥ 1 | Never for a gate-qualified park (all 10 have ≥ 1) |
| "in-park lodges" | `parkFacts.lodging.items.length > 0` — identical condition to `InsideThePark.tsx`'s own render check | Same component the place page renders | Every wave-1 park except Yellowstone (9 of 10) — none of the others have a sourced `lodging` block |
| "entrance fees" / "parking tag fees" | `pilotFeeKind(accessRow, parkFacts)`: `"parking_tag"` when `accessRow.entryRule.rule_type === "parking_tag"`, else `"entrance"` when `parkFacts.fees.entries.length > 0`, else `"none"` | n/a | Great Smoky Mountains gets "parking tag fees," not "entrance fees"; no wave-1 park hits `"none"` |

## 2. Final titles and descriptions, en/de/fr (all 10 parks)

Lengths shown as `(EN/DE/FR)`; all ≤ 60 (title) / 70–160 (description); all 30 strings are unique (every
one embeds the park's own name).

| Park | Title EN (len) | Title DE (len) | Title FR (len) |
|---|---|---|---|
| Yellowstone | Yellowstone Trip Planner: BZN Airport, Car & RV, Map (52) | Yellowstone: Flughafen BZN, Auto & Wohnmobil, Karte (51) | Yellowstone: Aéroport BZN, Voiture & camping-car, Carte (55) |
| Yosemite | Yosemite Trip Planner: FAT Airport, Car & RV, Map (49) | Yosemite Reiseplaner: Flughafen FAT, Auto & Wohnmobil, Karte (60) | Yosemite: Aéroport FAT, Voiture & camping-car, Carte (52) |
| Zion | Zion Trip Planner: SGU Airport, Car & RV, Map (45) | Zion Reiseplaner: Flughafen SGU, Auto & Wohnmobil, Karte (56) | Zion: Aéroport SGU, Voiture & camping-car, Carte (48) |
| Grand Canyon | Grand Canyon Trip Planner: FLG Airport, Car & RV, Map (53) | Grand Canyon: Flughafen FLG, Auto & Wohnmobil, Karte (52) | Grand Canyon: Aéroport FLG, Voiture & camping-car, Carte (56) |
| Glacier | Glacier Trip Planner: FCA Airport, Car & RV, Map (48) | Glacier Reiseplaner: Flughafen FCA, Auto & Wohnmobil, Karte (59) | Glacier: Aéroport FCA, Voiture & camping-car, Carte (51) |
| Acadia | Acadia Trip Planner: BHB Airport, Car & RV, Map (47) | Acadia Reiseplaner: Flughafen BHB, Auto & Wohnmobil, Karte (58) | Acadia: Aéroport BHB, Voiture & camping-car, Carte (50) |
| Rocky Mountain | Rocky Mountain Trip Planner: DEN Airport, Car & RV, Map (55) | Rocky Mountain: Flughafen DEN, Auto & Wohnmobil, Karte (54) | Rocky Mountain: Aéroport DEN, Voiture & camping-car, Carte (58) |
| Grand Teton | Grand Teton Trip Planner: JAC Airport, Car & RV, Map (52) | Grand Teton: Flughafen JAC, Auto & Wohnmobil, Karte (51) | Grand Teton: Aéroport JAC, Voiture & camping-car, Carte (55) |
| Arches | Arches Trip Planner: CNY Airport, Car, Map (42) | Arches Reiseplaner: Flughafen CNY, Auto, Karte (46) | Planificateur de voyage Arches: Aéroport CNY, Voiture, Carte (60) |
| Great Smoky Mountains | Great Smoky Mountains Trip Planner: TYS Airport, Car, Map (57) | Great Smoky Mountains: Flughafen TYS, Auto, Karte (49) | Great Smoky Mountains: Aéroport TYS, Voiture, Carte (51) |

| Park | Description EN (len) | Description DE (len) | Description FR (len) |
|---|---|---|---|
| Yellowstone | Nearest airport BZN for Yellowstone: route map, car and RV rental, park campgrounds, in-park lodges and entrance fees. (118) | Nächster Flughafen BZN für Yellowstone: Routenkarte, Auto- und Wohnmobilverleih, Campingplätze im Park, Lodges im Park und Eintrittsgebühren. (141) | Aéroport le plus proche BZN pour Yellowstone : location de voiture et de camping-car et frais d'entrée. (103) |
| Yosemite | Nearest airport: Fresno Yosemite International Airport (FAT) for Yosemite: route map, car and RV rental, park campgrounds and entrance fees. (140) | Nächster Flughafen FAT für Yosemite: Routenkarte, Auto- und Wohnmobilverleih, Campingplätze im Park und Eintrittsgebühren. (122) | Aéroport le plus proche FAT pour Yosemite : carte d'itinéraire, location de voiture et de camping-car, campings du parc et frais d'entrée. (138) |
| Zion | Nearest airport: St. George Regional Airport (SGU) for Zion: route map, car and RV rental, park campgrounds and entrance fees. (126) | Nächster Flughafen: St. George Regional Airport (SGU) für Zion: Routenkarte, Auto- und Wohnmobilverleih, Campingplätze im Park und Eintrittsgebühren. (149) | Aéroport le plus proche SGU pour Zion : carte d'itinéraire, location de voiture et de camping-car, campings du parc et frais d'entrée. (134) |
| Grand Canyon | Nearest airport: Flagstaff Pulliam Airport (FLG) for Grand Canyon: route map, car and RV rental, park campgrounds and entrance fees. (132) | Nächster Flughafen: Flagstaff Pulliam Airport (FLG) für Grand Canyon: Routenkarte, Auto- und Wohnmobilverleih, Campingplätze im Park und Eintrittsgebühren. (155) | Aéroport le plus proche FLG pour Grand Canyon : carte d'itinéraire, location de voiture et de camping-car, campings du parc et frais d'entrée. (142) |
| Glacier | Nearest airport: Glacier Park International Airport (FCA) for Glacier: route map, car and RV rental, park campgrounds and entrance fees. (136) | Nächster Flughafen: Glacier Park International Airport (FCA) für Glacier: Routenkarte, Auto- und Wohnmobilverleih, Campingplätze im Park und Eintrittsgebühren. (159) | Aéroport le plus proche FCA pour Glacier : carte d'itinéraire, location de voiture et de camping-car, campings du parc et frais d'entrée. (137) |
| Acadia | Nearest airport: Hancock County–Bar Harbor Airport (BHB) for Acadia: route map, car and RV rental, park campgrounds and entrance fees. (134) | Nächster Flughafen: Hancock County–Bar Harbor Airport (BHB) für Acadia: Routenkarte, Auto- und Wohnmobilverleih, Campingplätze im Park und Eintrittsgebühren. (157) | Aéroport le plus proche BHB pour Acadia : carte d'itinéraire, location de voiture et de camping-car, campings du parc et frais d'entrée. (136) |
| Rocky Mountain | Nearest airport: Denver International Airport (DEN) for Rocky Mountain: route map, car and RV rental, park campgrounds and entrance fees. (137) | Nächster Flughafen: Denver International Airport (DEN) für Rocky Mountain: Routenkarte, Auto- und Wohnmobilverleih, Campingplätze im Park und Eintrittsgebühren. (160) | Aéroport le plus proche DEN pour Rocky Mountain : carte d'itinéraire, location de voiture et de camping-car, campings du parc et frais d'entrée. (144) |
| Grand Teton | Nearest airport: Jackson Hole Airport (JAC) for Grand Teton: route map, car and RV rental, park campgrounds and entrance fees. (126) | Nächster Flughafen: Jackson Hole Airport (JAC) für Grand Teton: Routenkarte, Auto- und Wohnmobilverleih, Campingplätze im Park und Eintrittsgebühren. (149) | Aéroport le plus proche JAC pour Grand Teton : carte d'itinéraire, location de voiture et de camping-car, campings du parc et frais d'entrée. (141) |
| Arches | Nearest airport: Canyonlands Regional Airport (CNY) for Arches: route map, car rental, park campgrounds and entrance fees. (122) | Nächster Flughafen: Canyonlands Regional Airport (CNY) für Arches: Routenkarte, Mietwagen, Campingplätze im Park und Eintrittsgebühren. (135) | Aéroport le plus proche : Canyonlands Regional Airport (CNY) pour Arches : carte d'itinéraire, location de voiture, campings du parc et frais d'entrée. (151) |
| Great Smoky Mountains | Nearest airport: McGhee Tyson Airport (Knoxville) (TYS) for Great Smoky Mountains: route map, car rental, park campgrounds and parking tag fees. (144) | Nächster Flughafen: McGhee Tyson Airport (Knoxville) (TYS) für Great Smoky Mountains: Routenkarte, Mietwagen, Campingplätze im Park und Parkausweis-Gebühren. (157) | Aéroport le plus proche TYS pour Great Smoky Mountains : carte d'itinéraire, location de voiture, campings du parc et frais de vignette de stationnement. (153) |

Note: Yellowstone and Arches' shortest-fitting candidate drops the full airport name in favor of the bare
IATA code ("Nearest airport BZN for Yellowstone:") because the full-airport-name candidates ran past 160
characters once every available clause (route, vehicle, campgrounds, lodging, fees) is included — `fitText`
picked the next candidate down rather than truncating mid-word.

## 3. FAQ questions (same 3-category shape; a category is skipped when data is missing or this park's own
editorial Q&A already covers the topic)

Every pilot park shows the same 3 question templates in en/de/fr (localized; the quoted NPS sentence
itself stays in English on every locale, labelled "(NPS, English)"/"(NPS, Englisch)"/"(NPS, anglais)" on
de/fr, since translating an official quote would mean claiming NPS said something it did not say in that
language — the same rule `AccessTableDE.tsx` already follows for the `/no-reservation` table):

- "Do I need a reservation to enter {Park}?"
- "Which airport should I fly into for {Park}?"
- "What does it cost to enter {Park}?"

Exceptions:
- **Yellowstone**: the entry-rule question is dropped — its own editorial Q&A already asks "Do I need a
  reservation to enter Yellowstone?" verbatim. The airport and fee questions still generate normally.
- **Grand Canyon**: the entry-rule question is dropped too, even though its editorial question is a
  paraphrase ("Does Grand Canyon entry require a reservation?") rather than an exact-text match — dedupe
  matches by topic (a small keyword pattern: "reservation" + "enter"/"entry"), not literal string equality,
  specifically so a differently-worded editorial question still suppresses the duplicate.
- **Glacier**: its entry-rule answer states both NPS pages disagree and quotes both verbatim, with
  **two** source links (`sourceUrl`/`sourceUrl2`) rendered as two separate "Official park information" /
  "Second official NPS page" links — never a single yes/no.
- **Great Smoky Mountains**: its fee answer says "No per-vehicle entrance fee. A parking tag is required
  instead: Parking tag (daily) $5 · Parking tag (weekly) $15 · Parking tag (annual) $40." — never
  "entrance fees."

## 4. Rollback

Unchanged from the base report: remove a slug from `PLACE_TRUST_PILOT`, or empty the array, in
`src/lib/data/placePilot.ts`.

## 5. Photos (criterion e) — still unverified, must be checked visually after publish

As in the base report, this sandbox cannot reach the live Supabase `official_media_public` table, so
whether every wave-1 park has at least one official photo remains **unverified**, not failing, for all 10
pilot parks. **Before this goes live, someone with database/site access should open each of the 9 new
pilot pages and visually confirm a photo renders** (the page already degrades gracefully to no photo if
one is missing, same as any other non-pilot US park page, so this is a quality check, not a blocker).

## 6. Bundle delta (this fix, on top of pilot-wave-1)

Built production once on the pilot-wave-1 commit (before this fix) and once with this fix, summed gzip
size of every `.output/public/assets/*.js`:

- Before (pilot-wave-1, unfixed): 1,054,245 bytes gzip
- After (pilot-wave-1-fix): 1,056,343 bytes gzip
- **Delta: +2,098 bytes gzip** — within the +10 KB budget (combined with pilot-wave-1's own +551 bytes,
  the pilot feature's total delta over `main` is +2,649 bytes gzip).

No new raw-data leakage into the client bundle: the only new strings found in `index-*.js` beyond what
pilot-wave-1 already had are the DE/FR *phrase-table* translations themselves ("entrance fees," "parking
tag fees," etc. — the same kind of already-bundled UI string as "Park campgrounds"/"Park lodges"), never
raw `park-facts`/`access-rules`/`airport-park` JSON content.

## Verification run (this fix)

- `npx tsc --noEmit` — clean.
- `npx vitest run` (default TZ) — 135 passed, 5 skipped (1049 tests).
- `TZ=UTC npx vitest run` — same.
- `TZ=Europe/Istanbul npx vitest run` — same.
- New/updated tests: `pilotFaqs.test.ts` (parking-tag wording, dedupe for Yellowstone/Grand Canyon, Glacier
  dual source links, de/fr localization), `placeTrustPilot.test.ts` (per-part gating, no-English-fallback
  on de/fr for all 10 pilot parks).
