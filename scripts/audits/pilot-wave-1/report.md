# pilot-wave-1 — generalizing the Yellowstone "trust pilot" template to wave 1

Branch: `pilot-wave-1`. Draft PR only, not merged.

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
