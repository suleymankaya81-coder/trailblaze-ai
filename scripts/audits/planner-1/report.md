# planner-1: /national-park-trip-planner as a real planning page

**Setup**
- Branch `planner-1`, from `origin/main` at c0620ecd.
- English only; no de/fr routes added.
- Database access was read-only: SELECTs through the public REST API with the publishable key from `.env`.
  - The Lovable Cloud host was added to this cloud environment's allowlist (with approval) for these reads.
- No migrations, no writes, no schema changes, no `.env` changes.
- Partner/affiliate code, sitemap logic and indexability gates are untouched.

## Results

**Tests** (`tsc --noEmit`: 0 errors)

| Timezone | This branch | main c0620ecd |
|---|---|---|
| UTC | 799 passed, 10 failed, 4 skipped | 784 passed, 10 failed |
| Europe/Istanbul | 799 passed, 10 failed | 781 passed, 13 failed |
| America/Los_Angeles | 799 passed, 10 failed | — |

- The 10 failures are the **same 10 tests on main**: `src/test/traveler/acadiaPages.test.ts`, "partner coverage never decreases".
  - Its "before" snapshot still contains the Motorhome Republic Black Friday link.
  - Main's own last commit (c0620ecd "Remove Black Friday ads…") removed that link.
  - Not changed here (partner tests are out of scope); see the decisions.
- Main has 3 more failures under Europe/Istanbul: the `placeClimate` month shift that Part E fixes.
- SEO invariants, link graph (en/de/fr), sitemap, redirect, family and partner tests all pass. The planner stays in `STATIC_PATHS`; sitemap and lastmod are unchanged.

**Build** (gzip level 9, the same script for both)

| | main | planner-1 | Change |
|---|---|---|---|
| Total client JS | 1,027,279 | 1,029,994 | **+2.7 KB** |
| Index chunk | 477,347 | 478,735 | **+1.4 KB** |

- Budget: +10 KB each.
- No server table (climate, park facts, published rows) appears in any client chunk.

## Part A: data audit (read-only)

### A1. National-park rows
Files: `national_parks.csv`, `national_parks_by_country.csv`, `national_parks.sql` (the SELECTs), `fetch_rows.py`, `audit_parks.py`.

- **653** published `destination_type = 'national_park'` rows in **37 countries**, out of 3,231 published places.
- **0** lack a hero image; **0** lack coordinates.

Top countries:

| Country | Parks |
|---|---|
| Australia | 161 |
| United States | 61 |
| Canada | 60 |
| Finland | 41 |
| Norway | 35 |
| Sweden | 31 |
| Italy | 26 |
| Greece | 22 |
| Poland | 21 |
| Netherlands | 21 |
| … | … |

**Questionable rows:** 25 names lack a national-park designation in any of the site's languages.

| Country | Slug | Stored name | Proposed handling |
|---|---|---|---|
| au | clump-mountain-national-park-qld | Clump | rename (the slug holds the full name) |
| au | forty-mile-scrub-national-park-qld | Forty Mile Scrub | rename |
| au | hasties-swamp-national-park-qld | Hasties Swamp | rename |
| au | lake-bindegolly-national-park-qld | Lake Bindegolly | rename |
| us | grand-canyon | Grand Canyon | rename ("Grand Canyon National Park", the nps.gov page title) |
| us | black-canyon-of-the-gunnison | Black Canyon of the Gunnison | owner to confirm, then rename |
| ca | pingo-canadian-landmark | Pingo Canadian Landmark | not a national park → change type (owner) |
| ie | bru-na-boinne | Brú na Bóinne | a heritage site, not a national park → change type (owner) |
| hr | brijuni, kornati, paklenica | Brijuni, Kornati, Paklenica | owner to confirm designation, then rename |
| me | biogradska-gora, durmitor, lake-skadar, lovcen | … | owner to confirm designation, then rename |
| cz | bohemian-switzerland | Bohemian Switzerland | owner to confirm |
| nl | grenspark-kalmthoutse-heide | Grenspark Kalmthoutse Heide | cross-border park; owner to confirm |
| ca, es, fr, gr, nl, us | Fathom Five National Marine Park, Saguenay–St. Lawrence Marine Park, Sierra Nevada National and Natural Park, Guiana Amazonian Park, National Marine Park of Zakynthos, Het Nationale Park De Hoge Veluwe, Padre Island National Seashore, Redwood National and State Parks | — | the name already states an official national designation → keep |

- **Reviewed SQL, not applied:** `proposed-renames.sql` covers only the 5 rows whose slug or official page states the full name, and ends in `ROLLBACK`.
- **Proposed inclusion rule** (for owner approval; the page rule is unchanged in this task): a place is listed as a national park when `destination_type = 'national_park'` **and** its stored name carries an official national designation, in any language. Examples of designations:
  - National Park, Nationalpark, Parc national, Parco Nazionale, Parque Nacional, Nationaal Park;
  - Kansallispuisto, Nasjonalpark, Park Narodowy;
  - National Marine Park, National Seashore, "National and State Parks".
- Rows failing the rule go to a reviewed list: rename, or change `destination_type`. The rule would live in one function (`isPlannerPark` in `src/lib/seo/siteCounts.ts`).

### A2. "500 places" vs 653 parks

**Root cause:** `/trip-guides` used hard-coded strings ("500 guides", "363 guides", "228 guides", "500 places") instead of computed counts. Live today:

| Card | Was | Live (= what the hub lists) |
|---|---|---|
| All Destinations | "500 places" | **3,231** published places |
| Fly & Drive | "500 guides" | **3,156** |
| RV & Camping | "363 guides" | **490** |
| No Reservation | "228 guides" | **2,606** |

- The planner's 653 counts only national-park rows, so it was correct for what it counts.

**Fix: one count source**
- `src/lib/data/publishedRows.server.ts` `loadPublishedRows()`: one paged query (no 1,000-row cut-off), cached for 5 minutes per server process.
- Used by `getHubEntries` (Fly & Drive / RV / No Reservation hubs), `getNationalParkIndex` (planner) and the new `getSiteCounts`.
- `src/lib/seo/siteCounts.ts` `siteCountsFromRows()`: places, national parks (`isPlannerPark`), and the three family counts via `hubEntriesFromRows`, the same family decisions the hubs use.
- `/trip-guides` now shows `getSiteCounts()` values with thousands separators. Route-loop and corridor counts were already computed from their data files.

**Test** (`src/test/siteCounts.test.ts`) fails if:
- the family counts differ from the hub lists;
- the planner list differs from the national-park count;
- a surface stops reading the shared loader; or
- `/trip-guides` hard-codes a number again.

The `/trip-guides` fixture was updated to the new loader shape (`{ covers, counts }`, counts from the 2026-12-02 snapshot).

## Part B: featured parks
`FEATURED_PARKS` in `src/lib/seo/nationalParkPlanner.ts` is a typed constant of names and countries. `resolveFeatured()` matches the stored name in that country: the exact name first, otherwise "<name> National Park". It never guesses a slug; an unresolved entry is logged and skipped.

**All 16 resolved; none skipped.**

| Featured | Resolved slug |
|---|---|
| Yellowstone | yellowstone |
| Yosemite | yosemite |
| Zion | zion |
| Grand Canyon | grand-canyon |
| Glacier | glacier (US; the Canadian `glacier-national-park-bc` is a different country) |
| Acadia | acadia |
| Rocky Mountain | rocky-mountain |
| Grand Teton | grand-teton |
| Arches | arches-national-park |
| **Great Smoky Mountains** | **great-smoky-mountains** |
| Banff | banff-national-park |
| Jasper | jasper-national-park |
| Plitvice Lakes | plitvice-lakes-national-park |
| Lake District | lake-district-national-park |
| Fiordland | fiordland-national-park |
| Uluru-Kata Tjuta | uluru-kata-tjuta-national-park-nt |

**Great Smoky Mountains duplicate**
- There are two published rows: `great-smoky-mountains` (stored name "Great Smoky Mountains", type `national_park_region`) and `great-smoky-mountains-national-park` (type `national_park`). Both are in the sitemap.
- The site's own links treat **`great-smoky-mountains`** as canonical: the road-trip loop in `src/data/loops.json` and the place-guide images both use it.
- It is also the exact-name match, so it is the featured card.
- The `-national-park` row stays in the browse list, which shows `national_park` rows only.
- Owner decision: merge or redirect one of the two (not done here).

**Test:** all 16 resolve, in list order, against a read-only snapshot of published rows (`src/test/fixtures/planner/published-snapshot.json`, 666 rows: all national parks plus every row a featured name could match).

## Part C: page structure, in order

1. **Hero:** `PageHero`, image = the first featured park's hero (Yellowstone). Alt/credit behaviour unchanged.
2. **Lead (`plannerLead`):** "Plan a national park trip for free. Start with featured parks in the United States, Canada, Croatia, the United Kingdom, New Zealand and Australia, or browse all 653 national parks in 37 countries below. …"
   - It follows the featured order and uses stored totals only; with an empty list it states no numbers.
3. **Quick picker** (client state only, no dependency, no URL params, so canonical and robots are unchanged):
   - Controls: month (12), vehicle (Any / Car / RV-camper), country (Any + the 6 featured countries).
   - Shows the match count, an empty state ("No featured park matches — browse all parks below" + link) and Reset.
   - It filters only the featured cards, using the loader's compact record:
     - **months:** the months named by the park's stored best-season text (`genuineSeason(best_season)`, the same value place pages show);
     - **Car:** `accessKind` = road;
     - **RV:** road access plus the park's `rvCampingFamily` decision (an RV & camping guide exists);
     - **country**.
   - **Decision:** there is no existing "best months" helper. `bestTimeModel` gives warmest/driest months, and AGENTS.md forbids calling climate averages a best season. So months come from the stored best-season text, parsed, not recomputed.
   - Fiordland, Plitvice and Uluṟu have no verified stored season: their card shows no "Best time" line and they never match a month filter.
4. **Featured cards (16):**
   - photo (stored hero via `toCurrentOrigin`, `SafeImage`, `loading="lazy"`, width/height + aspect ratio, so CLS stays 0);
   - name, country, stored best time, access chip (road / ferry / fly-in) and an "RV-friendly" chip when the RV guide exists;
   - a **reservation note only when `src/data/park-facts` holds a dated reservation**: Acadia (Cadillac Summit Road), Rocky Mountain (timed entry), Zion (Angels Landing permit), Arches (Fiery Furnace permit), each with "official facts, checked <date>";
   - each card links to `destinationPath(slug)`.
5. **The 6 steps** follow the cards, with shortened text.
6. **Browse all parks by country:**
   - One closed `<details>` per country; all 653 park links stay in the server HTML.
   - Order: United States, Canada, then by park count (Australia's 161 stays collapsed).
   - Each country also links to its country page.
   - The country chips stay; a chip opens its country and scrolls to it, and a `#parks-xx` URL opens that country on load.
7. **FAQ** (visible text, **no FAQPage JSON-LD**), only from dated official facts (park-facts):

   | Question | Answers from |
   |---|---|
   | Which featured parks need a reservation to enter or drive a road? | 4 parks |
   | Which featured parks say no entry reservation is needed? | NPS statements for Yellowstone, Grand Canyon, Yosemite, Zion, Glacier, Grand Teton |
   | Which featured parks run a seasonal shuttle? | Acadia, Zion |
   | What does entry cost at the featured US parks? | fee lines, with checked dates |

   - **Dropped:** "Which parks are easiest without a car?". Every featured park's `accessKind` is "road" and no stored field says a park works without a car, so there is no factual answer.
   - Facts exist only for the 10 US parks, so the FAQ names only US parks.
8. **JSON-LD:**
   - breadcrumb (unchanged);
   - new `ItemList` of the 16 featured parks with absolute URLs (`SITE` + `destinationPath`), `<` escaped like the breadcrumb;
   - no other structured data.

**Components and data**
- `src/components/planner/PlannerSections.tsx`: picker, cards, browse, FAQ.
- `src/lib/data/plannerData.ts` (`buildPlannerData`): pure, shared by the server function and the tests.
- `nationalParks.functions.ts`: a thin server function.

## Part D: internal links
- **/trip-guides:** a planner card (existing `SplitBand` template) above the category cards, with the stored national-park total.
- **Home:** one text link, "National Park Trip Planner", under the existing "Trip guides" hub strip, using `SectionLink` like the strip's other links.
- The header is unchanged; place-page templates are unchanged.

## Part E: `periodText` timezone bug
- `src/lib/climate/placeClimate.ts` now uses an explicit English month table instead of `new Date("<Month> 1, 2001")`.
- Climate tests: 25/25 under UTC, Europe/Istanbul and America/Los_Angeles. On main, 3 fail under Istanbul ("Dezember 2001–November 2025").

## Verification (local dev servers, live data; before = main worktree, after = this branch)

Screenshots: `screens/planner-{375,1280}-{before,after}-{fold.png,full.jpg}`, `screens/trip-guides-…`, `screens/picker-{375,1280}-july-rv.png`. Checks: `screens/checks-{before,after}.json`.

| Check (planner) | 375 px | 1280 px |
|---|---|---|
| h1 | 1 | 1 |
| Duplicate h2 texts | none | none |
| Links in the park list | 690 (653 parks + 37 country links), all in closed `<details>` | same |
| Featured cards | 16 | 16 |
| Picker: July + RV | 8 matches | 8 matches |
| Picker: New Zealand + January | empty state shown | empty state shown |
| "Australia" chip | opens its section | opens its section |
| CLS | 0 | 0.001 (main: 0 / 0.001) |
| Horizontal overflow | 0 | 0 |

**Images**
- The sandbox cannot reach the Wikimedia image host, so photos render as fixed-size placeholders in the screenshots. `SafeImage` keeps the layout, so no shift.
- The image URLs are the stored hero images the place pages already display. One is a same-site asset path (`/__l5e/…`, Plitvice).
- No broken image was detected in the rendered DOM. A live check of the photo URLs after deploy is listed below as unverified.

## Open decisions for the owner (defaults applied)

1. **Inclusion rule for "national park" rows:** the default keeps today's rule (`destination_type = 'national_park'`). The proposed stricter rule and `proposed-renames.sql` (5 renames, `ROLLBACK` at the end) await approval. 20 other rows are listed above for review.
2. **Great Smoky Mountains duplicate:** the default features `great-smoky-mountains` (loops and guide images link to it); merging or redirecting the two records is left to the owner.
3. **Acadia partner-coverage snapshot:** it is stale since the Black Friday removal on main. The default leaves it failing, as it does on main. Recommendation: refresh `src/test/fixtures/traveler/acadia-targets.before.json` in a separate change.
4. **FAQ:** visible only; no FAQPage schema without approval.
5. **Card months:** they come from the stored best-season text. If climate-based months are wanted, a reviewed rule (not "best season") is needed first.

## Not verified here
- Photos loading in a real browser on the deployed site: image hosts are blocked in this sandbox.
- The live link-graph crawl after deploy: the repo link-graph test (en/de/fr) passes.
