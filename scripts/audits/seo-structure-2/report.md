# seo-structure-2 report

**Branch.** `seo-structure-2`, created from `main` at `2d2501a9`, which already contains seo-fixes-1 and seo-structure-1.

**What was not done.** Nothing was merged or published. Nothing was written to the database. No AI was called, and the service role key was not used. The private-schema protections are unchanged, and no new page is indexable.

**One environment change, with your approval.** I added `power.larc.nasa.gov` to this environment's network allowlist. It was needed for Part C (NASA POWER docs and API).

**Verification:**

| Check | Result |
|---|---|
| `tsc --noEmit` | pass |
| vitest | 89 files, 550 tests pass |
| Python pipeline tests | 129 pass |
| `claude-handoff/oceania` tests | 6 pass (previously 1 failing) |
| `claude-handoff/nordic` tests | pass |
| `vite build` | pass |

## Client JS (production build, `.output/public/assets`)

| Chunk | main (raw / gzip, bytes) | seo-structure-2 (raw / gzip, bytes) |
|---|---|---|
| index (entry) | 2,782,787 / 715,437 | 2,783,146 / 715,620 |
| DestinationPageView | 50,501 / 15,708 | 50,501 / 15,707 |
| maplibre-gl | 1,082,059 / 297,940 | 1,082,059 / 297,941 |
| All 94 JS files | 4,606,079 / 1,251,477 | 4,606,438 / 1,251,734 (+359 / +257) |

- The small increase is the glamping policy check (`guidePolicy.ts`) in shared code.
- `climate.json` (4.1 MB) appears in **no** client asset. A source-scan test enforces that only `src/lib/data/climate.functions.ts` imports it. That server function is not called by any route yet (it is gated), so the build currently leaves it out entirely.

## Part A: noindex rules

**A1. No-reservation.** One function, `noReservationIndexing()` in `src/lib/seo/guides.ts`, decides whether the page exists, whether it is indexable, and its robots value. It uses the same `knownFactsOnly` cleaning as before, now through one row mapper, `guideDestFromRow()`, which the sitemap and the hub share.

| Case | HTTP | Robots | In sitemap |
|---|---|---|---|
| permit level high or moderate, stored note is boilerplate only | 200, content kept | `noindex, follow` | no |
| permit level high or moderate, real note | 200 | (none, indexable) | yes |
| no qualifying level or no stored note | 404 | `noindex` | no |

Page counts:

- About **2,180** pages become noindex: 2,191 non-US no-reservation URLs were in the live sitemap (2026-11 snapshot), and 11 of them have a real note.
- The repository bundles count 2,349 boilerplate-only places and 11 with real notes; this includes places that are not in the live list.
- US pages are unchanged: about 415 live, with reviewed notes stored in the DB.
- Tests: `src/lib/seo/noReservationIndexing.test.ts` uses real stored strings and covers the noindex case, the index case, US unchanged, and the sitemap.

**A2. Hub lead.** `familyLead()` counts and describes only indexable entries, so "N guides for places where booking matters" excludes noindex pages. The A–Z list still links to every child page.

**A3. Trip-builder and Viator frames.**

- These pages already use meta robots: Trip Builder has `noindex, follow`; the experiences frames have `noindex, nofollow, nosnippet`.
- robots.txt does **not** disallow them, and a test (`noindexFrames.test.ts`) enforces this.
- No nofollow was added, because it would bring no indexing benefit.
- Links pointing at them:
  - about 3,169 en and 696 de "Customize" links to Trip Builder, one per road place;
  - per place page, 2 Viator iframes (ViatorPlaceBlock and TopShowcase) and 1 "Open tour listings separately" link that already has `rel="nofollow"`.

**A4. Noindex map.**

- `noindex_map.md` lists every noindex rule with its file and estimated page count; `noindex_counts.py` reproduces the counts.
- **`gsc-noindex.csv` is absent**, so the 1,015 Search Console URLs were not classified and I did not guess at them.

## Part B: New Zealand data

**B1. Root cause of "nz: batches not lossless".**

- Commit `7b76d7f4` (2026-11-20) corrected Te Urewera's identity directly in `nz-catalog.json`: the enwiki URL, coordinate source, identity status and source URLs.
- It did not rewrite `batches/nz-input-part02.json`, so the batch files no longer matched the catalog.

**Fix.**

- Added `claude-handoff/oceania/sync_batches.py`, which re-splits the catalogs into batches offline, and ran it. Only that one row changed.
- Added a rule to `oceania/AGENTS.md`: run the sync after any direct catalog edit.
- The test now passes.

**The 43 New Zealand places with no data in the repository** are a separate issue.

- They were published by an earlier pipeline, marked "existing published EN/DE" in `oceania/REPORT-2026-11-20.md`. Their content is in the database only, and they also have no stored route line in `routes.json`.
- The database host is not reachable from this session, and I did not invent any values.
- `nz-missing-fields.csv` lists, per place, the fields missing from the repository: tagline, best_season, permit_level, permit_note, nearest_airport_code, drive_minutes, route_line, travel_plan and source_packet.
- Coordinates exist for all 43, from the catalog.

**B2. AU/NZ completeness per field (repository data).**

| Field | AU (162) | NZ (55) |
|---|---|---|
| Coordinates | 162 | 55 |
| Climate (NASA POWER) | 162 | 55 |
| Tagline | 162 | 12 |
| Stored best_season value | 162 | 12 |
| Genuine season (`isSeasonText`) | 0 | 0 |
| Permit level | 162 | 12 |
| Real permit note | 0 | 0 |
| Airport code and drive minutes | 162 | 12 |
| Route line (`routes.json`) | 162 | 12 |
| Approved source packet | 162 | 12 |
| Plan with ≥ 1 day | 162 | 12 |
| Plan with ≥ 2 real days | 0 | 0 |

## Part C: climate (NASA POWER)

**C1. Official wording**, quoted verbatim from https://power.larc.nasa.gov/docs/referencing/ (fetched 2026-11-28):

> When POWER data products are used in a publication include both POWER's Reference and POWER's Data Reference in any work product or publication.
>
> POWER's Reference: "The data was obtained from National Aeronautics and Space Administration (NASA) Langley Research Center's Prediction Of Worldwide Energy Resources (POWER) project funded through the NASA Earth Science Division. When referencing POWER data products please include the service name, version number, and date accessed."
>
> POWER's Data Reference: "The data was obtained from the POWER Project's Hourly 2.x.x version on YYYY/MM/DD."
>
> Publication Notification: "The POWER Project kindly requests that users of POWER data products send a reference, web link and/or a reprint of any published papers, reports, or a brief description of other uses … to larc-power-project@mail.nasa.gov."
>
> Redistribution Notification: "To assist the POWER Project in providing the best service to the scientific community, the Project requests notification if POWER data is transmitted to other researchers."

- Also on the site: the POWER home page describes the data as "POWER's free, low-latency, high-accuracy, community-specific datasets" (https://power.larc.nasa.gov/).
- **No separate licence statement was found** on the docs pages I read: referencing, FAQs, data FAQ, API, climatology and acknowledgement.
- The licence terms beyond the citation and notification requests are therefore **unverified**. See Decision 4.

**C2. Script.** `scripts/climate/build_climate.py`:

- **Endpoint:** the point climatology API `/api/temporal/climatology/point`, community `RE`.
- **Parameters:** T2M, T2M_RANGE, T2M_MAX, T2M_MIN, PRECTOTCORR, RH2M.
- **Period:** the endpoint's pre-computed climatology. The API response says "pre-computed climatological period (January 2001 - December 2025)", API v2.10.2.
- **Requests:** sequential, with a 1 s pause and back-off on 429/5xx. The docs state no numeric rate limit; they list only HTTP 429 "Too Many Requests".
- **Cache and resume:** raw responses are cached in `scripts/climate/cache/` (gitignored), and the script resumes from the cache.
- **Coordinates:** the same stored coordinates as `nearby.json`.

**Derived values.**

- NASA's T2M_MAX and T2M_MIN are **period extremes**, not average highs. For example, London's July T2M_MAX is 33.96 °C.
- Average high and low are therefore computed as T2M ± T2M_RANGE / 2. The extremes are kept as `recordHigh` and `recordLow`.
- Monthly precipitation is PRECTOTCORR (mm/day) × days in the month.

**C3. Output.** `src/data/climate.json` has **3,231 / 3,231** places: monthly mean, high, low, record high and low, precipitation, humidity, and the grid-cell elevation. One request (`jasovska-cave`) had a connection reset and succeeded on the resumed run. The file stays server-side (see the JS section).

**C4. Daylight.** `src/lib/climate/daylight.ts` is a pure CBM day-length model, with refraction and polar day/night. Tests cover the equator (about 12 h), London, Sydney (seasons reversed) and Tromsø (24 h in June, 0 h in December).

**C5. Validation.** Numbers are in `climate_validation.json`; the script is `climate_audit.ts`.

- **Sanity checks** (high ≥ low, value ranges, warmest month in the local summer outside the tropics, a seasonal cycle present): **0 of 3,231 fail**.
- **Reference places:** 10 well-known places each in Europe, AU, NZ and the US were checked against broad plausibility bands that I set myself (not reference data). **40 / 40 are plausible.**

**Outliers and limits:**

| Issue | Count | Example |
|---|---|---|
| Grid cell mean elevation ≥ 1,200 m | 357 places | Yellowstone 2,153 m, Swiss National Park 2,144 m. The model adds a caveat. |
| Mountain-named place in a low grid cell (< 600 m) | 51 places | Teide National Park sits in a 138 m coastal cell, July high 23.1 °C. These are misleading for summits, and the Zugspitze cell at 1,207 m shows a 20.5 °C July high. All are excluded from the samples. |
| Places sharing identical monthly values with another place | 1,998 places in 644 grid cells | Lamington = Springbrook; Aoraki/Mount Cook = Franz Josef Glacier |
| Places where one point's climate is not the visitor experience | not counted | caves (for example Hölloch Cave), long road routes (for example Route des Grandes Alpes) |

**C6. Data layer (built, not enabled).**

- `src/lib/climate/bestTime.ts` provides `bestTimeModel()`, which returns:
  - the warmest, coolest, driest and wettest months;
  - the daylight range;
  - a monthly table;
  - grid caveats;
  - NASA's reference and data-reference wording.
- The model always has `indexable: false` and `basis: "climate averages"`, and its wording never says "verified" or "best time to visit is". `src/lib/data/climate.functions.ts` exposes it server-side, but no route calls it.

**C7. Samples.** `best-time-samples.md` has 30 samples each for Europe (spread across 30 countries), Australia and New Zealand. Nothing is published.

## Part D: itinerary and glamping

**D1. Itinerary rule** (`src/lib/seo/itinerary.ts`). A place qualifies only if its plan has at least 2 days of real content:

- a day counts only if it has at least one stop whose detail still has at least 8 words after `knownFactsOnly`;
- a day that repeats earlier stops does not count.

Eligible places are still `indexable: false` and not in the sitemap, and no route renders an itinerary guide.

Eligible places (stored plans in the repository; applied multi-day plans take precedence):

| Group | Places | With a plan | Eligible (≥ 2 real days) | Previous audit |
|---|---|---|---|---|
| Europe | 2,370 | 2,300 | **436** (301 with 2 days, 135 with 3) | 933 (a looser rule that also accepted ≥ 4 stops) |
| Australia | 162 | 162 | **0** (all plans are 1 day) | 0 |
| New Zealand | 55 | 12 | **0** | 0 |

Europe by country:

| Country | Places | Eligible |
|---|---|---|
| IT | 198 | 87 |
| DE | 168 | 69 |
| AT | 81 | 49 |
| ES | 164 | 42 |
| IS | 127 | 41 |
| NO | 140 | 34 |
| CH | 67 | 33 |
| IE | 133 | 27 |
| SE | 82 | 18 |
| GB | 144 | 14 |
| NL | 168 | 14 |
| FI | 94 | 5 |
| BE | 38 | 3 |

Countries with 0 eligible: HU, FR, GR, CY, AL, BG, PT, DK, EE, RO, LT, RS, PL, SK, HR, BA, MK, ME, CZ, MT, SI, LV, LU

**Samples.** `itinerary-samples.md` has 30 samples for Europe and none for AU/NZ, because no place there qualifies.

- Arrival lines show a drive time only when the stored access mode is confirmed as road.
- I found that the stored route for island places such as Røst could read as a car drive, so for those places the samples show only the nearest stored airport.

**D2. Glamping.**

- The saved live sitemaps contain glamping URLs only in `us-guides-glamping` (464). All non-US glamping sitemaps are empty, and no non-US glamping row is linked.
- I added a guard so that this cannot change by accident: `src/lib/seo/guidePolicy.ts` makes glamping US-only. A non-US glamping row becomes `noindex, follow` and is removed from guide sitemaps, sibling links and PlanDeeper links (tested).
- No partners were added.

## Decisions needed

1. **Search Console export.** Please add `scripts/audits/seo-structure-2/gsc-noindex.csv` so the 1,015 noindex URLs can be classified by rule.
2. **Shared grid cells.** 1,998 places share identical climate values with a neighbour, so best-time texts built from climate alone would be near-duplicates. Choose one:
   - require place-specific content in addition to the climate data (for example sourced sights or access);
   - or allow only one best-time guide per grid cell.
3. **Mountains, caves and long routes.** Either exclude these place types from best-time guides, or approve adding an elevation source so a lapse-rate correction or caveat can be applied. 357 high grid cells and 51 mountain names in low cells are flagged.
4. **NASA notification and licence.** NASA asks for notification when its data is published or redistributed. Do you want to email larc-power-project@mail.nasa.gov yourself? Please also confirm that the citation wording above is enough, since no separate licence text was found.
5. **The 43 NZ places.** Approve a read-only export of their stored fields from the database into the repository (needs DB network access from a session), or a regeneration from sources.
6. **Review.** Please review `best-time-samples.md` and `itinerary-samples.md`. Nothing becomes indexable or linked until you approve.
