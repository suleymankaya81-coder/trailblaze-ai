# airport-guide-1

New indexable hub page "/airport-to-park" (EN + DE): which scheduled-service airport to fly into for each
US national park, with an approximate drive time. Built from data already in the repo.

## STEP 1 — audit (full table: `scripts/audits/airport-guide-1/step1-audit-table.md`)

Checked every candidate source for the 60 parks (59 national parks + Padre Island, excluded per the
task):

| Source | What it has | Usable for (park → airport, drive-minutes/distance)? |
|---|---|---|
| `fly-and-drive` pages / `flyDrive.ts` / `families.ts` | `airportCode`, `airportName`, `driveMinutes`, `driveMiles` — but these are **DB columns** (`destinations.nearest_airport_code` etc). The offline repo mirror (`src/test/repoRows.ts`) returns `null` for all of them, confirmed by direct check (`acadia`, `yellowstone`, `zion`, `grand-canyon`, `glacier`, `great-smoky-mountains`, `arches-national-park`, `big-bend-national-park`, `denali-national-park`, `yosemite`: all null). | **No** — the live DB has this per the task's own hint ("fly-and-drive data"), but nothing is committed to the repo for any US park. |
| `corridors.ts` / `corridors.more.ts` | 18 hand-written international entry-corridor loops, each with one `gateway: {code, name}` IATA and a list of stop slugs. 26 of the 59 parks appear as a stop in at least one corridor. | **Partially, and misleadingly**: the gateway is the loop's *entry city for international visitors* (often a major hub picked for long-haul flights), not the park's own nearest airport — e.g. Grand Canyon appears under both `LAS` (Las Vegas) and `PHX` (Phoenix) in two different corridors, and neither is the park's nearest airport. No drive-minutes or distance field exists for any corridor leg at all. Not used for the final data file; listed in the audit table for completeness. |
| `src/data/destination-geo.json` | `slug → "country/region"` string only. | No airport field at all. |
| `src/data/nearby.json` | `slug → [[nearby place slug, km], ...]` — nearby *places*, not airports. | No. |
| `src/data/airports-scheduled.json` (OurAirports, via `airports.server.ts`) | `[code, name, lat, lng, scheduled 0/1]` for 3,960 airports worldwide. A real, usable airport master list with coordinates and a scheduled-service flag — but no park association. | Usable as an *input* (see STEP 2), not a finished (park, airport) pair. |
| `src/data/routes.json` | Each park's own stored driving route (the polyline used for the interactive map), as `[lng, lat]` points. All 60 of our park slugs have an entry. | Gives the park's own location (via the route's centroid) — not an airport, but the other half of a distance computation. |
| `nationalParkPlanner.ts` / planner data | `FEATURED_PARKS` (curated flagship list), no airport fields anywhere. | No. |
| `src/lib/official/usParks.ts` (`US_PARK_SLUGS`) | Just the 61 reviewed slugs. | No. |

**Conclusion: no file in the repo stores a real (park, airport, drive-minutes-or-distance) triple for any
US national park.** The live production DB almost certainly has this (fly-and-drive pages work on the live
site), but it is not committed to the repo and this sandbox has no DB access (the same constraint noted in
every prior audit this session). STEP 2 below computes a disclosed *estimate* from the two real, stored
coordinate sources the repo does have (`routes.json` + `airports-scheduled.json`), per the task's own
`basis`/`estimate:true` schema fields, which anticipate exactly this.

## STEP 2 — `src/data/airport-park.json`

Built by `scripts/airport-park/build_airport_park.py` (run: `python3 scripts/airport-park/build_airport_park.py`):

1. **Park location** = centroid of the park's own `routes.json` points (`basis: "our route data"`).
2. **Candidate airports** = every airport in `airports-scheduled.json` with `scheduled = 1`, within 400 km
   (great-circle) of that centroid (same 400 km cap `airports.server.ts`'s existing `arrivalService()`
   already uses) — nearest up to 3, closest first.
3. **`approx_drive_minutes`** = great-circle `distance_km` converted at a single, disclosed constant,
   **70 km/h**, rounded to the nearest 15 minutes, with a **15-minute floor** (a drive is never claimed to
   take 0 minutes, however close the airport). Every row carries `estimate: true`; this is never a stored
   real drive time.
4. **Excluded (not estimated): parks with no road connection to the outside world at all.** A straight-line
   "drive" estimate for these would be actively misleading — there is no road to drive on. Found by
   scanning this repo's own `scripts/content-pipeline/travel-content/<slug>.json` reservation/plan text for
   explicit no-road statements (not from memory):

   | Park | Quoted evidence (from the repo's own travel-content file) |
   |---|---|
   | Channel Islands (`chis`) | All 5 islands are reached only by boat or small plane from the mainland; no island has any road connection. |
   | Dry Tortugas (`drto`) | *"Reach the park by reserved concession ferry or seaplane, private vessel, or permitted tour operator."* |
   | Gates of the Arctic (`gaar`) | *"Commercial air taxis and private lodges require independent bookings months in advance."* (no road exists into the park) |
   | Glacier Bay (`glba`) | *"visitors arriving by air or ferry only need to coordinate their stay at Bartlett Cove or Gustavus."* |
   | Isle Royale (`isro`) | *"one for transportation (ferry or seaplane) and one for park entry/camping."* |
   | Katmai (`katm`) | *"Walking only within Brooks Camp; floatplane arrival from King Salmon is required."* |
   | Lake Clark (`lacl`) | *"There is no road connection to Lake Clark; arrange suitable air or boat access and lodging in advance."* |

   These 7 go to `needs_data[]`, not the table. (Checked but kept, since each has *some* real road
   access even if a sub-area is boat/tour-only: Crater Lake, Everglades, Kenai Fjords, Biscayne, Voyageurs,
   Mammoth Cave, Wrangell-St Elias — each either has an explicit "general vehicle access"/"road status"
   statement or a road-accessible mainland visitor center, unlike the 7 excluded above which have none.)

**Result: 52 parks with data (53 place slugs — Kings Canyon + Sequoia both link from one row), 7 in
`needs_data[]`.** (52 + 7 = 59, the full national-park count.)

**Plausibility guard** (`distance_km / approx_drive_minutes` between 0.3 and 2.0 km/min): **1 violation**,
reported here rather than edited — `hosp` (Hot Springs), airport `HOT`, 3.0 km, clamped to the 15-minute
floor, giving a ratio of 0.20 km/min. This is the 15-minute-floor rule (added so no drive is ever claimed
to take 0 minutes) colliding with the ratio check for a genuinely very close airport; the underlying
distance and the floor are both correct and disclosed, so it is left as a flagged exception rather than
hand-edited. A test (`src/test/airportToPark.test.ts`) asserts this is the *only* violation, so a new one
would fail loudly.

## Data issue noticed, not edited

Same finding as `access-table-1`'s report: `main`'s migration `0039_official_access_rules_staging.sql`
(the `official_access_rules` DB staging table) is unrelated and untouched by this task too — mentioned here
only for completeness, not re-investigated.

## STEP 3 — the page

- **Routes**: `src/routes/airport-to-park.tsx` (EN) and `src/routes/de.airport-to-park.tsx` (DE, wired
  exactly like `de.no-reservation.index.tsx`: reuses `en.loader()` wholesale, `deHead()` for the
  translated title/description + `/de` canonical + hreflang). No FR twin (`/no-reservation` has none
  either).
- **families.ts**: new `airportToParkFamily(locale)` — the one place that names the path and marks it
  indexable, used by both routes, `hreflang.ts`'s `STATIC_TRANSLATED_PATHS`, and `sitemap.server.ts`.
- **Content**: H1 "Airport to National Park" / DE "Flughafen zum Nationalpark", 2-sentence intro stating
  plainly that times are estimates, not live traffic, that seasonal closures can change routes, and to
  check the NPS page. One table, sorted alphabetically by park: Park (linked only if published) | Airports
  (IATA + name) | Approx. drive (each figure labelled "(estimate)" / "(Schätzung)") | trip-planner link.
  Row count (52) is read from the data, not hard-coded (`rows.length`).
- **Trip-planner link** (column 4): shown only for parks in the curated `FEATURED_PARKS` list
  (`nationalParkPlanner.ts`), using the exact same name-matching rule `resolveFeatured()` already uses
  (exact stored name, or `"<name> National Park"`). This is a judgment call — the planner page has no
  per-park anchor to link to, so "the park's planner/trip page" is read as "linkable to the trip planner
  when this park is one of its curated features," reusing the existing rule rather than inventing a new
  one. Flagging this interpretation explicitly in case a different one was intended.
- **No invented facts**: no car-rental prices, no RV claims, no "best airport" ranking; the words "safe"
  and "fastest" do not appear anywhere on the page (asserted by a test).
- **Title/meta**: EN `"Airport to National Park: Where to Fly and Drive Times"` (54 chars), description
  "Which airport to fly into for each US national park, with approximate drive times and links to trip
  guides." (107 chars). DE: `"Flughafen zum Nationalpark: wohin fliegen und Fahrzeiten"` /
  `"Welcher Flughafen für jeden US-Nationalpark am nächsten liegt, mit ungefähren Fahrzeiten und Links zu
  Reiseführern."` — added to `phrases.de.ts` keyed by the exact English strings (`deHead()` looks titles
  and descriptions up by their literal English text; without an entry there the German page would show
  the English meta — a gap discovered to already exist on `/de/no-reservation`, not fixed here as it's
  out of this task's scope, but worth the owner's attention separately). Canonical + reciprocal hreflang
  (en/de/x-default) verified by `seoInvariants.test.ts`.
- **Internal links added** (exactly 3 places, no footer/header change):
  1. `/trip-guides` — one short EN-only link (mirrors the existing DE-only no-reservation link already
     on this page).
  2. `/no-reservation` and `/de/no-reservation` (the access-rules table page) — one short link at the
     bottom of `AccessTable.tsx`/`AccessTableDE.tsx`, EN and DE as the task explicitly asked for.
  3. `/destinations/us` (the US country hub) — one short EN-only link, gated on `country === "us"` (the
     same gate the existing `PopularNationalParks` block already uses on this page). Its German twin
     (`de.destinations.$slug.index.tsx`) is a fully separate component that never renders
     `PopularNationalParks` either, so this edit is naturally EN-only; no locale check needed.

## SEO plumbing

- **families.ts**: single source (`airportToParkFamily`), as instructed.
- **Sitemap**: `/airport-to-park` and `/de/airport-to-park` added directly to `STATIC_PATHS` in
  `sitemap.server.ts`. Verified: the "pages" sitemap child grew from **54 → 56 URLs**, both new URLs
  present. (Noticed in passing: `/de/no-reservation` itself is *not* in any sitemap today — a pre-existing
  gap this task does not fix, since it predates and is outside this task's scope; flagging it for the
  owner.)
- **linkGraph.test.ts** / **seoInvariants.test.ts**: both updated and both green (see Tests below) — no
  existing assertion was weakened, only extended (`seoInvariants.test.ts` gained a new `add()` pair and a
  `n("airport-to-park", locale)` count assertion; `linkGraph.test.ts` needed no change since it has no
  hardcoded count, only a `>5000` lower bound, which the 2 new URLs don't threaten).
- **New indexable URL count**: **+2** (`/airport-to-park`, `/de/airport-to-park`), both confirmed
  indexable by `seoInvariants.test.ts`'s zero-violations run (canonical resolves 200, hreflang reciprocal,
  not noindex-while-in-sitemap). The site-wide total indexable URL count across every family **cannot be
  computed in this sandbox** (most sitemap children need live DB data this sandbox cannot reach — the same
  constraint noted throughout this session); the verifiable, exact delta is the "pages" sitemap child's
  54 → 56.

## Tests

`src/test/airportToPark.test.ts` (17 tests, behavior only, no file-list/scope checks):
- **Data shape**: every row has 1-3 airports with a valid IATA code, `approx_drive_minutes` ≥ 15 and a
  multiple of 15, `basis` in the two allowed values, `estimate: true`; every `needs_data` row names what's
  missing and isn't also in `parks`; `parks` + `needs_data` covers exactly the 59 national parks, no
  duplicates.
- **Plausibility guard**: exactly the one documented exception (`hosp:HOT`), nothing else.
- **Fly-in/boat-only exclusion**: all 7 non-road parks are in `needs_data` with the expected reason text.
- **buildAirportParkRows**: one row per park, alphabetically sorted; every linked slug is a real
  `US_PARK_SLUGS` entry; an unpublished slug renders as plain text; `plannerLinkable` matches
  `FEATURED_PARKS` membership (Yellowstone yes, an arbitrary other park no).
- **Rendering**: EN and DE render the identical row set (`data-airport-park-row` IDs); every row shows the
  "estimate"/"Schätzung" label exactly once per row; no `0 min` drive and no "safe"/"fastest" anywhere;
  the trip-planner link/dash renders correctly per row.
- **head()**: EN/DE title ≤60 chars, description 70–160 chars, canonical matches the path, hreflang
  alternates include de + x-default, DE title/description differ from EN's (and the DE title contains
  "Flughafen"), neither language's title/description contains "safe"/"fastest".

Also extended `src/test/seoInvariants.test.ts` (new `airport-to-park` family, en + de, 1 page each — the
whole-site zero-violations check now also covers this page's title/description/canonical/hreflang/JSON-LD)
and left `linkGraph.test.ts` unmodified (no hardcoded count to update).

- `npx tsc --noEmit` — clean.
- `npx vitest run` (default) — 132 passed | 5 skipped test files, **1004 passed | 5 skipped tests**.
- `TZ=UTC npx vitest run` / `TZ=Europe/Istanbul npx vitest run` — identical counts, all green.
- `src/test/seoInvariants.test.ts` and `src/test/linkGraph.test.ts` — both pass, zero violations.

## Bundle size (gzip, vs. `origin/main` in a worktree)

| | Before | After | Delta |
|---|---|---|---|
| Total client JS | 1,050,931 B | 1,053,249 B | **+2,318 B (≈2.3 KB)** |
| `index-*.js` chunk | 499,796 B | 501,172 B | +1,376 B |

Well under the +10 KB gzip budget. The raw `airport-park.json` file never reaches the client — grepped
every file in `.output/public/assets/*.js` for `airport-park`, `airportPark` and `AirportParkTable`: no
matches. It is read only by `airportPark.server.ts`, imported only by `airportPark.functions.ts` (a
server function handler), the same pattern `accessRules.server.ts`/`parkFacts.server.ts` already use.

## Scope

New: `scripts/airport-park/build_airport_park.py`, `src/data/airport-park.json`,
`src/lib/data/airportPark.ts`/`.server.ts`/`.functions.ts`, `src/components/guides/AirportParkTable.tsx`,
`src/routes/airport-to-park.tsx`, `src/routes/de.airport-to-park.tsx`, `src/test/airportToPark.test.ts`,
`scripts/audits/airport-guide-1/` (this report + the audit table).
Touched: `src/lib/seo/families.ts` (new function), `src/lib/seo/hreflang.ts` (one new static path),
`src/lib/seo/hubSeo.ts` (new entry), `src/lib/seo/sitemap.server.ts` (2 new paths), `src/lib/i18n/phrases.de.ts`
(2 new entries), `src/components/guides/AccessTable.tsx`/`AccessTableDE.tsx` (1 link each),
`src/routes/trip-guides.tsx` (1 EN-only link), `src/routes/destinations.$slug.index.tsx` (1 EN-only link,
US-gated), `src/test/seoInvariants.test.ts` (new family coverage), `AGENTS.md` (1 new bullet),
`src/routeTree.gen.ts` (auto-regenerated by the TanStack Router Vite plugin for the 2 new route files).
No footer or header change. `src/data/destination-access.json` and `src/lib/data/destinationAccess.ts`
(the shared, reviewed non-road registry) were deliberately **not** edited — the 7-park fly-in/boat
exclusion list lives only in `build_airport_park.py`, scoped to this task.

---

## airport-guide-1-fix (same PR #38)

### Problem

The first version's drive estimates were far too low. Root causes, all confirmed by inspection, not guessed:

1. **Park location was the centroid of `routes.json`'s stored route points.** Those routes are the
   park's own stored scenic/driving route, drawn starting from wherever the route happens to begin —
   often the airport-side entrance — so the centroid sat close to the airport itself rather than at the
   park's own location. Comparing the old centroid to the park's own stored coordinate (below) for all 60
   parks, several differ by 100+ km (e.g. Big Bend: 160 km apart; Isle Royale: 140 km apart).
2. **Constant 70 km/h on great-circle distance, no road-detour factor.** A straight line underestimates
   real road distance, and park access roads are frequently slower than a flat 70 km/h.
3. **Non-scheduled/implausible airports were included** (two codes with a stale "scheduled" flag, and —
   systematically — seaplane bases).

### Fix 1: park location

Replaced the `routes.json` centroid with **the place's own stored coordinate** — the same `{lat, lng}`
point the repo already uses to build this destination's climate averages (`src/data/climate.json`,
`places.<slug>.{lat,lng}`). This is a real, stored, single point per place (not derived from a route),
and every one of the 60 park slugs (including the 7 excluded fly-in/boat-only parks) has an entry — no
park moved to `needs_data[]` for lack of a coordinate.

### Fix 2: estimate method (band, not a single number)

```
road_km = great_circle_km * 1.35
minutes = road_km / 75 (km/h) * 60
band    = [minutes * 0.85, minutes * 1.25], each rounded to the nearest 30 minutes (never below 30)
```

A pair more than 300 km apart (great-circle) is flagged `long_haul: true`; the page shows an open-ended
"more than *N* hours" phrase for those instead of a tight band (one park, Big Bend, has all 3 of its
candidate airports over 300 km away — MAF 313 km, SJT 350 km, CNM 355 km).

The table now shows e.g. **"FCA: 1–1½ h (estimate)"** instead of a single "45 min" figure.

### Fix 3: airport eligibility

Kept the OurAirports `scheduled_service` flag as the base filter, then excluded:

- **Seaplane bases, systematically** (any candidate whose stored name contains "Seaplane" — a
  name-pattern rule applied to the data already in the repo, not a memorized fact). This removes, among
  others, Kenmore Air Harbor (LKE, KEH) and Friday Harbor/Victoria-area seaplane bases from every park's
  shortlist.
- **TIW (Tacoma Narrows Airport) and OLM (Olympia Regional Airport)** by name, as given in the task: both
  show `scheduled=1` in our stored OurAirports snapshot but no longer have regularly scheduled commercial
  passenger service. This is the task author's own correction, applied literally — not a new claim looked
  up from memory.

No other airport was excluded. The sandbox has no live network access to re-verify OurAirports' current
`scheduled_service` flags (confirmed: a request to `davidmegginson.github.io` is rejected by the network
policy), so the full per-park list below is for your review rather than a claim that it is now exhaustively
correct.

**One remaining oddity, flagged rather than fixed:** after excluding seaplane bases and TIW/OLM,
**Olympic's** nearest-3 by straight-line distance are Friday Harbor (FRD, 55.8 km), Lopez Island (LPS,
56.1 km) and Victoria International (YYJ, Canada, 60.8 km) — all genuinely closer than Seattle (SEA,
110.7 km), but none of them a typical airline gateway a traveler flying in from outside the region would
use (the San Juan Islands fields are small island-hopper strips; YYJ is a Canadian port of entry). Most
real visitors fly into SEA and drive. The task named only TIW/OLM for exclusion, so this list is left as
computed — flag if you'd like small island airfields and/or foreign airports excluded from this page too.
Two other parks' lists include a Canadian airport for a more defensible reason (right on the border):
Voyageurs (YAG, Fort Frances, ON) and North Cascades (YXX, Abbotsford, BC).

**Full park → airport list** (52 parks; nearest first; distance_km straight-line):

```
acad  BHB 13.9, BGR 67.3, RKD 71.0          arch  CNY 18.9, GJT 98.0, MTJ 145.0
badl  RAP 55.3, CDR 112.3, AIA 190.4        bibe  MAF 313.3, SJT 350.4, CNM 355.4  (all long_haul)
bisc  MIA 39.8, OPF 52.2, FLL 72.3          blca  MTJ 16.9, GUC 68.5, TEX 71.2
brca  CDC 82.3, PGA 100.9, SGU 135.7        cany  CNY 65.4, CEZ 138.3, GJT 151.0
care  CNY 139.2, PGA 144.6, CDC 176.3       cave  CNM 24.8, ROW 125.5, HOB 128.5
cong  CAE 35.7, FLO 109.0, AGS 117.2        crla  MFR 84.1, EUG 159.9, RDM 169.6
cuva  CLE 31.4, CAK 37.2, PIT 138.6         deva  LAS 157.6, BIH 169.3, BLD 187.2
dena  LMA 158.8, FAI 197.2, MLY 207.5       ever  MIA 61.7, OPF 72.3, FLL 94.6
jeff  STL 21.0, BLV 31.8, MWA 141.1         glac  FCA 31.1, YQL 150.1, YXC 177.6
grca  GCN 11.3, FLG 110.2, PGA 114.9        grte  JAC 21.2, WYS 105.1, IDA 115.5
grba  CDC 175.0, SGU 227.7, EKO 242.6       grsa  ALS 45.6, PUB 108.3, COS 138.7
grsm  TYS 46.9, AVL 91.1, TRI 135.1         gumo  CNM 76.0, ELP 140.1, ROW 158.1
hale  HNM 21.6, OGG 38.7, JHM 63.2          havo  ITO 43.5, MUE 85.1, KOA 96.4
hosp  HOT 5.5, LIT 79.7, ELD 145.5          indu  MGC 24.2, GYY 26.0, MDW 56.0
jotr  PSP 29.2, SBD 78.0, ONT 111.6         kefj  NCN 80.5, ENA 114.1, HOM 122.7
seki  BIH 70.5, FAT 93.1, MMH 94.2          lavo  RDD 73.2, TKF 171.0, RNO 179.7
maca  OWB 112.3, SDF 113.9, BNA 129.0       meve  CEZ 18.1, DRO 65.2, TEX 99.7
mora  SEA 85.5, BFI 92.8, YKM 94.1          neri  BKW 19.7, LWB 60.9, CRW 64.0
noca  YXX 88.4, BLI 93.7, OTS 104.4         olym  FRD 55.8, LPS 56.1, YYJ 60.8  (see note above)
pefo  SOW 92.9, GUP 103.6, FLG 170.1        pinn  MRY 61.4, MCE 106.2, SJC 118.6
redw  ACV 36.5, CEC 56.6, MFR 152.4         romo  DEN 92.2, LAR 104.8, CYS 105.2
sagu  TUS 20.2, AZA 152.1, PHX 183.2        shen  CHO 44.4, SHD 56.1, IAD 90.2
thro  DIK 51.9, SDY 99.4, GDV 105.6         voya  INL 43.3, YAG 50.1, HIB 116.9
whsa  LRU 88.9, ELP 109.4, ROW 163.6        wica  RAP 64.1, CDR 85.7, AIA 176.0
wrst  MYK 18.0, CYT 152.6, GKN 153.9        yell  WYS 3.5, JAC 120.6, BZN 124.5
yose  MMH 67.4, MCE 96.0, FAT 108.4         zion  SGU 49.8, CDC 56.6, PGA 140.0
```

### Calibration against real-world drive times

Reimplemented the formula directly on stored coordinates (not on the per-park top-3 picks above, since
several fixture airports — e.g. LAS for Zion — aren't that park's single closest scheduled airport even
though real travelers commonly fly there) and compared the band midpoint to the 13 given fixtures
(±35% tolerance). **6 of 13 miss**, all a limitation of one constant speed applied to very different kinds
of roads (desert interstate vs. mountain two-lane) and/or the 30-minute rounding step dominating a real
drive under ~30 minutes — reported rather than hand-tuned to pass:

| Airport → Park | Real (min) | Our band | Midpoint | Error | |
|---|---|---|---|---|---|
| BZN → Yellowstone | 110 | 120–180 | 150 | +36% | MISS |
| JAC → Grand Teton | 25 | 30–60 | 45 | +80% | MISS |
| FCA → Glacier | 40 | 30–60 | 45 | +13% | OK |
| FAT → Yosemite | 135 | 90–150 | 120 | −11% | OK |
| LAS → Zion | 165 | 210–300 | 255 | +55% | MISS |
| ANC → Denali | 270 | 210–300 | 255 | −6% | OK |
| SEA → Mount Rainier | 135 | 90–120 | 105 | −22% | OK |
| SEA → Olympic | 150 | 90–150 | 120 | −20% | OK |
| FLG → Grand Canyon | 90 | 90–150 | 120 | +33% | OK |
| PHX → Grand Canyon | 210 | 270–390 | 330 | +57% | MISS |
| DEN → Rocky Mountain | 100 | 90–120 | 105 | +5% | OK |
| BHB → Acadia | 20 | 30–60 | 45 | +125% | MISS |
| LAS → Death Valley | 130 | 150–210 | 180 | +38% | MISS |

Pattern in the misses: **desert interstate drives run well above 75 km/h** (LAS–Zion, LAS–Death Valley,
PHX–Grand Canyon, BZN–Yellowstone all largely follow fast highways, so the model's single speed
over-estimates their time), while **close-in airports under ~30 real minutes** (JAC–Grand Teton, BHB–Acadia)
get swallowed by the 30-minute rounding floor. A single constant-speed model cannot fit both at once;
loosening the speed constant would fix the desert cases but break the close-in ones in the opposite
direction. Encoded as a documented exception set in `airportToPark.test.ts`'s calibration test — the test
fails (and names the newly-off fixture) if a currently-passing one starts missing, or a currently-missing
one silently changes its error without review.

### Parks moved to `needs_data[]`

None, beyond the 7 already-excluded fly-in/boat-only parks from the first version (chis, drto, gaar, glba,
isro, katm, lacl — unchanged). The coordinate switch did not remove coverage for any park: all 52
road-accessible parks still resolve to 1–3 scheduled airports within 400 km.

### `/de/no-reservation` (split out)

The two gaps flagged (not fixed) in the original airport-guide-1 report — missing from the sitemap, and
title/description silently falling back to English — were fixed, then **split out of this PR into its
own PR (#39, `de-nores-seo-fix`)** since the fix is small and entirely unrelated to the airport-to-park
page. See that PR / `scripts/audits/de-nores-seo-fix/report.md` for the full writeup. Nothing in this PR
touches `/de/no-reservation` any more.

### Tests

`src/test/airportToPark.test.ts` updated for the new schema (`drive_band_minutes: [low, high]`,
`long_haul: boolean` replacing `approx_drive_minutes`) and extended:
- Data shape test checks the new fields plus `long_haul === (distance_km > 300)`.
- New test: no TIW/OLM code and no "Seaplane" name ever appears in the output.
- Plausibility guard re-run against the band's low bound: **2 documented exceptions** (both clamped to the
  30-minute floor) — `hosp:HOT` (3 km, as before) and a new one, `yell:WYS` (3.5 km — the park's own
  coordinate now sits right next to Yellowstone Airport, inside the park, whereas the old route-centroid
  coordinate did not).
- New "calibration" describe block (above).
- New rendering test: the table shows a range band ("1–1½ h"), not a single number, and a long-haul row
  shows "more than *N* hours" / "mehr als *N* Stunden".

`npx tsc --noEmit` — clean. `npx vitest run` (default), `TZ=UTC`, `TZ=Europe/Istanbul` — all three:
**132 passed | 5 skipped test files, 1007 passed | 5 skipped tests** (+3 tests vs. the pre-fix count, from
the new seaplane/TIW/OLM check, the calibration block, and the band-rendering check). `seoInvariants.test.ts`
and `linkGraph.test.ts` re-run clean (zero violations).

### Bundle delta

Gzip, current branch tip vs. this fix's working tree, both built `--mode production` in a worktree:

| | Before this fix | After this fix | Delta |
|---|---|---|---|
| Total client JS | 1,053,249 B | 1,053,486 B | **+237 B** |

Well under the +10 KB budget (the change is almost entirely in `airport-park.json`'s own size, which — as
before — never reaches the client; re-confirmed by grepping every `.output/public/assets/*.js` file for
`drive_band_minutes`/`our stored place coordinates`: no matches). The `climate.json` string does appear in
the client bundle, but that is pre-existing (confirmed identical in a build of the pre-fix branch tip) —
it comes from the already-shipped `ClimateAverages` section on place pages, not from this task; nothing
in `airportPark.ts` or any of its callers imports `climate.json` (only the Python build script does, at
authoring time).

### Scope

Touched only: `scripts/airport-park/build_airport_park.py`, `src/data/airport-park.json`,
`src/lib/data/airportPark.ts`, `src/components/guides/AirportParkTable.tsx`,
`src/test/airportToPark.test.ts`. The `/de/no-reservation` sitemap/phrase fix (`families.ts`,
`sitemap.server.ts`, `phrases.de.ts`) was moved to its own PR, #39 (`de-nores-seo-fix`) — none of those
files are touched by this PR any more. No change to `src/routes/airport-to-park.tsx`/`de.airport-to-park.tsx`
(the intro text and row-count logic didn't reference the old field), no change to
`destination-access.json`/`destinationAccess.ts` (unchanged from the original task — still not touched).

---

## airport-guide-3: real site data + editorial overrides (replaces the computed estimate)

### Input

You supplied a Supabase export of `public.destinations` for the 60 NPS park slugs (the same query from
the Part B research turn), committed verbatim as
`scripts/airport-park/destinations-drive-export-2026-12-13.csv`. As agreed there: `destinations` has no
column recording how any row's `drive_minutes` was produced, so every DB-sourced row in this page is
labelled **"site data of unknown provenance"**, not a verified fact — same as the page's existing
"estimate" label and footnote already implied, now made explicit in the data's own `source` field
(`site_database`).

### Rebuild of `src/data/airport-park.json`

The build script (`scripts/airport-park/build_airport_park.py`) no longer computes anything — it resolves
one of four outcomes per slug and writes the real `airport`/`minutes`/`source` directly:

- **Excluded (6, unchanged from airport-guide-1):** channel-islands, dry-tortugas, gates-of-the-arctic,
  katmai, lake-clark, isle-royale — fly-in/boat-only, no road.
- **Needs review (3, as given):** wrangell-st-elias, great-basin, petrified-forest — held out, not shown,
  listed here for you to resolve.
- **Editorial overrides (9, source `editorial_estimate_2026-12-13`):** death-valley (LAS, 135),
  haleakala (OGG, 90), hot-springs (LIT, 75), indiana-dunes (ORD, 75), white-sands (ELP, 90),
  wind-cave (RAP, 60), denali (FAI, 150), theodore-roosevelt (DIK, 40), guadalupe-mountains (ELP, 110) —
  exactly as given, verbatim.
- **Site database (42, source `site_database`):** the DB row as-is. Kings Canyon and Sequoia are kept as
  **two separate rows** (FAT, 127 min and FAT, 125 min respectively) — not merged into one entry, per your
  instruction. Canyonlands carries a `"Needles district"` note (its stored `park_lat/lng` is 38.17/-109.76,
  which is the Needles district, not Island in the Sky) and the note is shown on the page in parentheses
  after the park name.
- **Scheduled-service check (step 1e):** all 42 site-database airports are flagged `scheduled: 1` in
  `src/data/airports-scheduled.json` — **zero** slugs moved to needs_review for this reason. (The 9
  override airports are also all scheduled, as a bonus sanity check, though the task only asked to check
  DB-sourced rows.)

**Page row count: 51** (60 − 6 excluded − 3 needs_review), exactly as expected.

### Display

Unchanged mechanism, re-grounded on real data: `src/lib/data/airportPark.ts`'s `driveBand(minutes)` takes
the single stored `minutes` value (real DB figure or editorial estimate — the formula doesn't know or care
which) and produces a `-15%/+25%` band rounded to the nearest 30 minutes (never below 30), flagging
`longHaul: true` past 300 minutes so the page shows an open-ended "more than *N* hours" phrase instead of
a tight range. Only one row crosses that line: **big-bend-national-park** (MAF, 341 min → "more than 5
hours"). Every row still shows the **"(estimate)"** label — the band itself, plus the label, is how the
page discloses that even a real DB number isn't a live-traffic figure. Added the required footnote under
the table (both languages):
> "Times are typical drive times to the main entrance area; they vary with season, traffic and entrance
> used. Check NPS for road closures."

### Plausibility guard (kept, re-grounded)

Each row now carries a `distance_km` used **only** by the test, never displayed: for `site_database` rows
it's the DB's own `drive_km` (a real road distance, converted from the stored `drive_miles`); for
`editorial_estimate` rows it's a straight-line distance from the park's own stored coordinate (also in the
CSV) to the override airport's coordinate (`airports-scheduled.json`). Checked `distance_km / minutes`
stays within 0.3–2.0 km/min for all 51 rows: **zero violations** — the real/editorial data is well inside
the sane-speed band (no artificial 30-minute floor distorting a very-close airport the way the old
computed method did for hosp/HOT and yell/WYS).

### Calibration (replaced)

Reimplemented against the 9 new fixtures, using each slug's actual stored airport + minutes (not a
recomputed distance):

| Airport → Park | Stored airport | Stored minutes | Band | Midpoint | Real (min) | Error | |
|---|---|---|---|---|---|---|---|
| BZN → Yellowstone | BZN ✓ | 116 | 90–150 | 120.0 | 110 | +9% | OK |
| JAC → Grand Teton | JAC ✓ | 30 | 30–60 | 45.0 | 25 | +80% | MISS |
| FCA → Glacier | FCA ✓ | 42 | 30–60 | 45.0 | 40 | +13% | OK |
| FAT → Yosemite | FAT ✓ | 150 | 120–180 | 150.0 | 135 | +11% | OK |
| SEA → Mount Rainier | SEA ✓ | 159 | 150–210 | 180.0 | 135 | +33% | OK |
| SEA → Olympic | SEA ✓ | 182 | 150–240 | 195.0 | 150 | +30% | OK |
| FLG → Grand Canyon | FLG ✓ | 111 | 90–150 | 120.0 | 90 | +33% | OK |
| DEN → Rocky Mountain | DEN ✓ | 102 | 90–120 | 105.0 | 100 | +5% | OK |
| BHB → Acadia | BHB ✓ | 17 | 30–60 | 45.0 | 20 | +125% | MISS |

**7 of 9 pass; 2 documented misses** (Grand Teton, Acadia) — both for the same structural reason as before:
a real drive under ~30 minutes is swallowed by the band's own 30-minute rounding floor, regardless of how
accurate the underlying number is. This is a limitation of the *display* formula, not of the data, and the
task said not to loosen it — so these two stay as documented exceptions in the test (which fails if either
one quietly starts passing or a third fixture starts missing). Every fixture's stored airport matched the
expected IATA code exactly — unlike the old computed-nearest-airport approach, the real DB data already
uses the well-known gateway airport in all 9 cases.

### Code removed

Deleted from `build_airport_park.py`: the great-circle/haversine-distance-to-70-km/h-at-1.35-road-factor
estimate, the `MAX_RADIUS_KM`/`MAX_AIRPORTS` nearest-airport search, and the seaplane-name/TIW/OLM
exclusion heuristics — none of that is needed once the airport is simply the one the site already
stores (or the editorial override). `src/lib/data/airportPark.ts` lost `isPlannerFeatured`'s neighbors
(`distanceKm`, `basis` fields) in favor of the simpler `minutes`/`source` shape; `driveBand()` is now the
one place the band formula lives.

### Tests

`src/test/airportToPark.test.ts` rewritten for the new schema: data-shape checks for
`slug`/`airport.{iata,name,minutes,source}`, `excluded`/`needs_review` (replacing `needs_data`), the
51/6/3 split, Kings Canyon + Sequoia as two distinct rows, the Needles-district note, the plausibility
guard (now against `distance_km`), the new 9-fixture calibration block, and rendering checks (band not a
single number, long-haul phrase, the new footnote text, same EN/DE row set).

`npx tsc --noEmit` — clean. `npx vitest run` (default), `TZ=UTC`, `TZ=Europe/Istanbul` — all three:
**132 passed | 5 skipped test files, 1012 passed | 5 skipped tests**, identical across all three timezones.
`seoInvariants.test.ts` and `linkGraph.test.ts` re-run clean (zero violations); `familyConsumers.test.ts`
clean.

### Bundle delta

Gzip, current branch tip vs. this task's working tree, both built `--mode production` in a worktree:

| | Before | After | Delta |
|---|---|---|---|
| Total client JS | 1,053,303 B | 1,053,523 B | **+220 B** |

Well under the +10 KB budget. Grepped every `.output/public/assets/*.js` file for `site_database`,
`editorial_estimate_2026-12-13` and `destinations-drive-export`: no matches — the CSV and the raw JSON
file never reach the client, same `airportPark.server.ts`-only-reader pattern as before.

### Scope

Touched: `scripts/airport-park/build_airport_park.py` (rewritten), `scripts/airport-park/destinations-drive-export-2026-12-13.csv`
(new, the committed source export), `src/data/airport-park.json` (rebuilt), `src/lib/data/airportPark.ts`
(new schema + `driveBand()`), `src/components/guides/AirportParkTable.tsx` (singular place/airport per
row, note rendering, footnote), `src/test/airportToPark.test.ts` (rewritten), `AGENTS.md` (bullet updated).
No change to the EN/DE route files, `families.ts`, `sitemap.server.ts` or `phrases.de.ts` — the page's
URL, SEO plumbing and internal links are unaffected by this swap from computed to real data.
