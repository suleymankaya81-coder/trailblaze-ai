# seo-structure-3 report

**Branch.** `seo-structure-3`, created from `origin/main` at `c3e46b17`. I checked first that `64c8ad05` (the seo-structure-2 climate data) is an ancestor of `main`: it is.

**Hard rules kept:**

- `main` was not touched. Nothing was merged or published.
- Nothing was written to the database, and the service role key was not used.
- No AI model was called. The 60 French UI phrases in D2 and the new product and label strings were translated by hand as plain text.
- Nothing new is indexable. The country/region best-time model and the locale gate ship OFF or gated.

**Network.** The only live-site access was read-only public GET requests to wildparkroutes.com: sitemaps, and sampled pages for D1. They were sequential at about 1 request per second, and the raw HTML is cached outside the repo.

**Verification:**

| Check | Result |
|---|---|
| `tsc --noEmit` | pass |
| vitest | 98 files, 588 tests pass |
| Python pipeline tests | 129 pass |
| Oceania and Nordic catalog tests | pass |
| `vite build` | pass |

**JavaScript (production build, `.output/public/assets`):**

| | main (raw / gzip, bytes) | seo-structure-3 (raw / gzip, bytes) | Change |
|---|---|---|---|
| index (shared entry chunk) | 2,782,787 / 715,437 | **1,564,643 / 461,296** | −1,218,144 / −254,141 |
| DestinationPageView | 50,501 / 15,708 | 56,184 / 17,983 | +5,683 (climate section) |
| All 94 JS files | 4,606,079 / 1,251,477 | **3,393,618 / 999,632** | −1,212,461 / −251,845 |

- None of these appears in any client asset: `climate.json`, `daily-route-points.json`, the card-photo wave table, `routes.json`, `nearby.json`.
- I checked by searching the built files for data-only strings. Source-scan tests in `lazyScript.test.ts` enforce it.

---

## Part A: zero-404 and zero-redirect internal link graph

### A1. Root causes of the 48 Search Console 404s

| Cause | Where | Fix |
|---|---|---|
| The hub query (`guideHubs.functions.ts`) did not select `access_type`. Island and ferry places therefore looked like road places on `/fly-and-drive` and `/rv-camping`, so the hub cards (and, since seo-structure-1, the A–Z list) linked to pages whose own route answers 404. | hub and A–Z links (the URLs were never in the sitemap, which already read `access_type`) | `access_type` is now selected, `accessType` is a **required** input to every family rule (the compiler finds any caller that forgets it), and a test checks the hub query |
| The stored column defaults to `"road"`, which overrode the reviewed non-road list. | `destinationAccess.ts` | The reviewed `destination-access.json` now wins |
| `r-ros-rrs-femundsmarka-national-park` comes from an earlier slugify that turned "ø" into "-", and the parser took "ros" as the airport code. | old crawled URL | `parseFlyDriveCandidates()` tries every 3-letter split; the route sends ONE 301 to the canonical slug, or 404 |

Repo data alone reproduces the failure: under the old hub logic, 28 non-road places (64 non-road rows in repo data) got a fly-and-drive hub entry that the route answers with 404. With the fix, that count is **0**.

### A2. One eligibility function per family

The functions live in `src/lib/seo/families.ts`:

- `flyDriveFamily`
- `rvCampingFamily`
- `noReservationFamily`
- `placeGuideFamily`, for the stored best-time, things-to-do, itinerary and glamping guides
- `placePageFamily`

Each returns `{exists, indexable, inSitemap, linkable, path, robots}`.

**Consumers that now call these functions:**

- route loaders (404 and redirect) and robots meta;
- sitemaps, including guide sitemaps, which now list the canonical guide path;
- hub and A–Z lists (`hubEntries.ts`);
- PlanDeeper, FlyDrive breadcrumbs, JSON-LD and internal guide links (`landingPages.functions.ts`).

**Guards:**

- `familyConsumers.test.ts` fails if any consumer calls the underlying rules directly.
- The new best-time and itinerary models stay gated (`itinerary.ts`, `countryBestTime.ts`). Glamping stays US-only (`guidePolicy.ts`).
- hreflang for family pages comes from the same loader, so a German version exists exactly when the English one does.
- `llms.txt` lists only hub pages.

### A3. Link-graph test (`src/test/linkGraph.test.ts`)

**What it emits:** every sitemap child (with hreflang), the hub and A–Z lists (en and de), PlanDeeper, nearby places, breadcrumbs, JSON-LD, and the Header, for every place in en and every translated place in de and fr. That is **26,194 distinct internal URLs**, of which 17,356 are sitemap URLs.

**What it asserts:** each URL resolves (via `resolveUrl.ts`, which mirrors the route rules) to a **200 final canonical page**. Sitemap URLs must also be indexable. The Search Console 404 fixtures must never be emitted, and must answer 404 (or one 301 to a 200).

**Result:** 0 non-200 URLs, and 0 fixture URLs emitted.

**Data used.** Repo rows plus stored-state evidence from the live family sitemaps (`src/test/fixtures/live-family-pages.json`) and the indexable guide list (`indexable-guides.json`). The Search Console 404 fixtures are the 15 URLs listed in the request: you gave examples, not all 48.

### A4. Redirect sources found and fixed

| Source of internal redirects | Before | After |
|---|---|---|
| Header, homepage hero and homepage country links on /de and /fr pages pointed at localized country pages for every country | 38 of 40 countries had no German/French page (302 to English) with the 2026-11-27 translation set | Links go through LocalLink, localized only when the page exists. With today's translations, 1 German country still has no page, and its link now goes to English |
| Nearby, PlanDeeper and other place links on de/fr pages were localized for every place | every untranslated place | Localized only for translated places (`translated-places.json`) |
| Legacy `/de|fr/destinations/<slug>` for an untranslated place: 301 then 302 (a chain) | 144 German places today (all places at the 2026-11-27 snapshot: 2,533 de / 2,608 fr) | One 301 straight to the English page (`finalPlacePath`) |
| Legacy `/fr/destinations/<slug>` was not rewritten at all (`canonicalPath` handled only `/de`) | every French two-segment URL | Handled |
| Legacy root guide URLs (`/<slug>-glamping`, …) for the 36 US places without guides: 301 then 404 | 144 URLs | Plain 404 (`$landing` redirects only to existing guides). The other 1,856 make one 301 to a 200 |
| Guide sitemap and guide links used the stored root path (`/<slug>-<suffix>`) | every listed guide went through a 301 | Canonical `/destinations/<c>/<r>/<place>/<guide>` |

`src/test/legacyRedirects.test.ts` covers every pattern:

- two-segment URLs for all places in en, de and fr;
- root guides for every US place × 4 types;
- root single-segment slugs;
- unknown slugs, which answer 404;
- the old fly-and-drive slug format.

Each must be exactly one 301 to a 200, or a 404. There are no chains or loops.

**Limitation.** Two-letter place slugs (`ro`, `sr`, …) collide with country codes, so `/destinations/ro` is the Romania page. Their legacy two-segment URL cannot map to the place.

### A5. Counts

- Internal 404 links (repo-reproducible): 28 → **0**.
- Redirecting internal links and sitemap URLs: listed above → **0**, according to the link-graph test.
- Search Console counts cannot be re-measured from here; they update after recrawl.

---

## Part B: "Climate averages" on place pages

- **Section:** `ClimateAverages.tsx` (en/de/fr). It shows a 1–2 sentence summary (warmest/coolest, driest/wettest), a monthly table (average high and low, rainfall, daylight), the grid-area sentence (B3), a high-grid elevation note, and NASA's referencing text verbatim.
- **Units:** US pages show °C and °F; all others °C only.
- **Wording:** always "climate averages", never "best season". There is no structured data for the table, and titles and meta are unchanged.
- **Coverage:** **3,180** places show the section and **51** do not. The 51 are mountain names in grid cells under 600 m (0 places failed the sanity checks).
- **B2 decision:** I chose to omit the section, rather than show a line saying only regional values exist. The data would be misleading at a summit, and the earlier rule says to omit unknown facts rather than explain their absence.
- **Server side:** `climateForPlace()` passes only this place's 12 rows. `climate.json` (4.1 MB) is not in any client chunk. DestinationPageView grows by 5.7 KB of code.
- **Tests:** `placeClimate.test.ts` covers en with °F, de with a decimal comma and month names, fr, the exclusions, and no NaN/undefined/null/empty cells across all 3,180 places × 3 languages. The leak tests also pass.

---

## Part C: country/region best-time guide (gated draft)

- **Model:** `src/lib/climate/countryBestTime.ts`. It computes monthly medians and the 10th–90th percentile spread across **distinct** grid cells, the warmest/coolest/driest/wettest months, daylight at the median latitude, the child place links, and the NASA attribution. It is always `indexable=false`, `inSitemap=false` and `route=null`.
- **Rule:** ≥ **10 distinct grid cells**; places with identical stored values count once, and excluded places are not counted. Why 10: below it, the median and percentile spread rest on a handful of points. At 5, the region count triples (46 → 152) with unstable 5–9-cell regions.
- **If enabled:** **35 countries + 46 regions = 81 pages**, linking to **3,120** place pages. The countries below the threshold are CY (2 cells), LU (2), ME (8), MT (1) and SI (7).
- **Samples:** `country-best-time-samples.md` has 10 countries in en, plus de and fr for Italy, Norway and Australia.
- **US caveat:** a single US median spans very different climates (spread −4.6 to 16.7 °C in January), so state-level regions are more useful than a country page there.

---

## Part D: "Crawled – currently not indexed"

### D1. Measurement

- **Script:** `locale_quality.py`, reading live pages read-only; results in `locale_quality.json`.
- **First sample:** 255 pages from the 2026-11-27 translation set.
- **Larger sample:** see the "D1 extended" note at the end.

| Group (live) | Pages | Median words | Median unique words | English share | Title = English | hreflang self + x-default | Reciprocal |
|---|---|---|---|---|---|---|---|
| fr / fr | 25 | 1,374 | 666 | 1.3 % | 4 | 25 | 25 |
| fr / us | 25 | 1,893 | 969 | 1.0 % | 0 | 25 | 25 |
| de / it | 25 | 1,081 | 540 | 4.2 % | 7 | 25 | 25 |
| de / us | 25 | 1,535 | 823 | 0.5 % | 0 | 25 | 25 |
| en / it, fr, us | 75 | 1,178 | 579 | – | – | 75 | – |
| fly-and-drive (en) | 40 | 790 | 357 | – | – | 40 | – |
| no-reservation (en) | 40 | 601 | 218 | – | – | 40 | – |

**Findings:**

- **Text volume and language mix are fine.** de/fr pages are not thin and not mostly English: no page has more than 20 % English. Canonical and hreflang are correct and reciprocal on every sampled page.
- **The French phrase table was corrupt.** 120 entries in `phrases.fr.generated.json` (the first 120 sorted keys) were shifted, so each one showed another phrase's French or English text. This has been the case since the file was created (commit `af7ec4ba`).
- **The same English strings appeared on every de/fr page.** Examples: "Or choose an RV · Motorhome Republic" (100 % of pages), the 11 trip-essentials products, the reservation fallback sentence, and "Where to park the rig near X".
- **Some localized titles were identical to English (fr 4 of 50, de 7 of 50).** All were long names, where the title fell back to the bare name.

**Likely reason for "crawled, not indexed".** German and French translations were extended to nearly every place after 2026-11-27: German 698 → 3,087 places, French 623 → 3,231 (live sitemaps). So many de/fr pages are new and very similar in structure to their English page. Search Console's own data is needed to separate "new, not yet indexed" from "rejected"; the locale gate (D3) is ready for the second case.

### D2. Fixes

- **French phrase table repaired.**
  - 60 values recovered exactly: the shifted block held (English, French) pairs for its first 60 keys.
  - 60 lost values translated by hand.
  - `phrasesIntegrity.test.ts` now fails on any shifted value or dropped number. The German table is clean.
- **Fixed English strings translated (de/fr):** the booking-strip alternative, all trip-essentials purposes, names and descriptions (32 strings), "Reservations", "Official reservation info", and the RV section title pattern.
- **Reservation fallback localized.** `permitFallback` now has en/de/fr wording, and its "Check the official park site…" sentence is removed. "Planning X" is localized too.
- **Titles.**
  - Long names are shortened by middle elision with the language's suffix kept (`shortName`), so de/fr titles never equal the English one.
  - Same-name places get " – Region" (`titleName`).
- **Result.** The invariants suite now also checks "title/description identical to the English page". It finds 0 in the repo heads (711 de and 50 fr place heads, plus 3,161 de fly-and-drive and 2,775 de no-reservation heads).

### D3. Locale index gate (built, OFF)

- **Code:** `src/lib/seo/localeGate.ts`, with one constant, `LOCALE_INDEX_GATE = false`.
- **When ON:** a de/fr place page with translation coverage < **0.5** becomes `noindex, follow`, leaves the de/fr sitemaps, and leaves every hreflang cluster (en, de and fr pages and sitemap alternates).
- **Coverage metric:** `translationCoverage.ts` gives the share of translatable words (tagline, day titles, stop details) present in the target language rather than English.
- **Why 0.5:** the measured distribution is bimodal. For German: median 1.0, 25th percentile 0.82, a cluster under 0.3. 0.5 splits them; between 0.5 and 0.8 only 15 more pages would be caught.
- **Would affect (repo-measured translations):**

| Locale | Measured | Below 0.5 |
|---|---|---|
| de | 641 | **144** (22 %) |
| fr | 38 | **0** |

- **Cause of the German cases.** Typically the stored German day texts belong to an older one-day plan, while the English plan is now multi-day, so the later days show in English.
- **Limitation.** Only translations stored in the repo can be measured. `build-translated-places.py` keeps the `thin` list, and a full measurement needs the stored translation fields.
- **Tests:** `localeGate.test.ts` covers both states.

### D4. Fly-and-drive and no-reservation pages

| Family (live sample) | Median words | Median unique words | Note |
|---|---|---|---|
| fly-and-drive | 790 | 357 | — |
| no-reservation | 601 | 218 | 31 of 40 sampled pages are already `noindex, follow`: the seo-structure-2 rule for boilerplate-only notes |

**What distinguishes them.** In both families, the unique text is mostly the stored facts (airport, drive time, reservation note). Pages without a real reservation note have the least unique text. Those are exactly the ones now noindexed, out of the sitemap and with no FAQ or generic reservation panel (A2/E2).

---

## Part E: whole-site SEO invariants

### E1/E2. Suite and fixes

- **Suite:** `src/test/seoInvariants.test.ts`.
- **Pages built per run:** 3,231 place heads (en), 711 de and 50 fr place heads (every stored translation in the repo), 3,161 × 2 fly-and-drive, 2,775 × 2 no-reservation, 490 × 2 rv-camping, all corridors and loops in en and de, plus every sitemap.

**Violations on the first run (this branch after Parts A–D) → after the fixes:**

| Family | Before | After |
|---|---|---|
| place en | 2,413 descriptions under 70 characters; 6 duplicate titles | 0 |
| place de/fr | 4 short descriptions; later also 2 doubled "X : X :" French descriptions | 0 |
| fly-and-drive en/de | 1,928 / 1,582 short descriptions; 7 "Check official" leaks in JSON-LD; 6 duplicate de titles | 0 |
| no-reservation en/de | 2,076 / 1,928 short descriptions; 2,349 empty FAQPage each; 6 duplicate titles each; 13 de titles equal to English | 0 |
| rv-camping en/de | 397 / 360 short descriptions | 0 |
| road-trips en/de | 4 / 3 short descriptions | 0 |
| sitemap | place pages without tagline/hero were listed although noindex (rule existed only in robots) | `placePageFamily` drives both |

**Code fixes:**

- `travelDescription` extends fact lines under 70 characters with the family's stored-fact sentence.
- `faqPage` emits nothing without answers.
- "Check official…" sentences are dropped by `knownFactsOnly`.
- The fly-and-drive reservation FAQ appears only with a stored note.
- The no-reservation panel shows no generic text.
- `localizedPlaceDescription` builds French descriptions; `titleName`/`shortName` keep titles unique.

**Structure checks:** `structureGuards.test.ts`.

- **H1:** only the 8 shared hero/layout components contain an `<h1>`, exactly one each, and route files with their own H1 do not also render a hero.
- **Live sample (D1):** every sampled page had exactly one H1.

**Limitation.** Stored guide titles and descriptions (best-time, things-to-do, itinerary, glamping) live in the database and cannot be built from the repo. Their head builder is covered through the link graph and sitemap only.

### E3. Index chunk

The index chunk shrank by **1.22 MB raw / 254 KB gzip** (target was ≥ 0.4 MB):

- `daily-route-points.json` (441 KB) moved to `dayRoutePoints.server.ts`; pages receive `dayRoutePoints`.
- The card-photo wave and Canada tables (845 KB) moved to `cardPhotos.server.ts`; pages receive `cardPhotos`, and `offerPhoto` takes the place's photos.

**Left in the index chunk, with reasons:**

- `destination-geo.json` (128 KB): needed client-side for every link.
- `phrases.*.generated.json` (about 170 KB): synchronous `tp()` during hydration.
- `translated-places.json`: now 7 KB, after switching to the "except" form.

### E4. robots.txt and sitemaps

- robots.txt does not block `/trip-builder` or `/experiences` (tested), so their meta noindex is readable.
- The `lastmod` rule from seo-structure-1 holds (tested).
- Every sitemap file is under 50,000 URLs and 50 MB (tested across all 165 children). The largest are the fly-and-drive and no-reservation families, at about 3,160 and 2,775 URLs in repo data.

---

## What remains (justified)

1. **Search Console re-measurement** of the 48 × 404, 177 redirects and 1,807 not-indexed pages has to wait for Google to recrawl. All code-side sources are fixed and test-guarded.
2. **Full locale-gate coverage** needs the stored translation fields of all 3,087 de and 3,231 fr pages. The repo holds them for 679. The script and the `thin` list format are ready.
3. **Database-only guide titles and descriptions** (stored place guides) cannot be checked from the repo.
4. **The 43 New Zealand places** are out of scope (Part F).

## Decisions taken (defaults)

- B2: omit the climate section for excluded places (no "regional values only" line).
- C2: N = 10 distinct grid cells.
- D3: threshold 0.5; the gate ships OFF.
- A1: island and ferry fly-and-drive URLs stay 404 rather than redirecting to the place page, because they never existed as pages.

---

## D1 extended (live, 350 pages, sampled from the current translation set)

The sample covers 15 places per locale and country, for the top 6 countries per language, plus their English pages and 80 family pages.

| Locale / country | Median words | Median unique words | English share | Pages > 20 % English | Title = English | hreflang ok / reciprocal |
|---|---|---|---|---|---|---|
| fr / it | 1,381 | 629 | 0.9 % | 0 | 4 | 15 / 15 |
| fr / us | 1,888 | 1,237 | 0.9 % | 0 | 0 | 15 / 15 |
| fr / nl | 1,279 | 550 | 1.4 % | 0 | 0 | 15 / 15 |
| fr / au | 1,301 | 598 | 1.4 % | 0 | 0 | 15 / 15 |
| fr / de | 1,370 | 612 | 1.4 % | 0 | 0 | 15 / 15 |
| fr / es | 1,420 | 662 | 1.3 % | 0 | 3 | 15 / 15 |
| de / it | 1,069 | 507 | 3.8 % | 0 | 4 | 15 / 15 |
| de / us | 1,525 | 1,036 | 0.5 % | 0 | 0 | 15 / 15 |
| de / nl | 998 | 415 | 3.8 % | 0 | 0 | 15 / 15 |
| de / au | 1,023 | 473 | 0.7 % | 0 | 0 | 15 / 15 |
| de / de, es | 1,048 / 1,131 | 498 / 540 | 3.8 % | 0 | 0 / 2 | 15 / 15 |
| en (same places) | 1,053–1,545 | 445–1,001 | – | – | – | 90 / – |

**Totals on the live site (main):**

- **No redirects or noindex:** 0 of the 180 de/fr place pages redirected, and none is noindex.
- **H1:** every one of the 350 pages has exactly one H1.
- **Titles identical to English:** 13 of 180 de/fr pages (long names). This branch fixes that, and the invariants suite holds it at 0.

**English text that remained on de/fr pages** (count of sampled pages), all fixed on this branch:

| Text | Pages |
|---|---|
| "Or choose an RV · Motorhome Republic" | 180 |
| The reservation fallback ("Reserving your first nights early…") | 60 |
| Trip-essentials product notes | 42 / 41 |
| "3 · Where to park the rig near …" | 36 |

**Still English: stored region and place names.** For example, "Alle Reiseziele in Castile and Leon" (3 pages) and English names of French or Italian parks. These come from stored names that have no translation; changing them needs a stored-name translation run, which was not done here.
