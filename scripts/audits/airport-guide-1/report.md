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
