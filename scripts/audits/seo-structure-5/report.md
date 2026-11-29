# seo-structure-5 report: the 43 database-only New Zealand places

**Branch.** `seo-structure-5`, created from `origin/main` at `f5ad0d72` (the merge of seo-structure-4). I checked first that `19ac7a2c` is an ancestor of `main`: it is. The input export came in commit `6ea1f3e5`.

**Hard rules kept.** No database access or writes, no publish, no merge, no AI calls, and no service role key. No value was invented: every new field comes from the export, and empty fields stay empty.

**Verification:**

| Check | Result |
|---|---|
| `tsc --noEmit` | pass |
| vitest | 100 files, 601 tests pass |
| Python pipeline tests | 129 pass |
| Oceania catalog tests, including "nz: batches not lossless" | pass |
| `validate_catalogs.py` | pass |
| `vite build` | pass |

## 1. Export validation

Script: `validate_export.py`; results in `validation.json`.

| Check | Result | Detail |
|---|---|---|
| 43 rows | pass | 43 |
| unique slugs | pass | 43 |
| all slugs listed in nz-missing-fields.csv | pass | all 43 |
| csv has no slug missing from the export | pass | none |
| all slugs published in destination-geo.json | pass | — |
| region_slug matches destination-geo.json | pass | all match |
| coordinates within 0.01° of the catalog | pass | all 43 within 0.01° |
| no secrets or credentials | pass | none found |
| status published | pass | — |
| country nz | pass | — |
| travel_plan present | pass | — |

The field types are clean: numbers are numbers, the plan is an object, and booleans are booleans.

## 2. Import

**What was written.** `scripts/content-pipeline/oceania/import_db_export.py` writes `oceania/completion/<slug>.json` for each place, in the same per-place format as the other 211 Oceania places: `airport`, `route`, `bundle.summary`, `bundle.travel` and `payload`.

**Status.** The new files have status **`published-export`**, so the produce, prepare and publish flows (which only select `facts` or `prepared`) skip them. The importer refuses to overwrite pipeline output.

**Stored text.**

- Copied as-is: best season, permit note and headline, and the travel plan.
- The site's filters decide what shows: `genuineSeason`, `knownFactsOnly` and `cleanTravelPlan`, through `guideDestFromRow` and `destinations.functions`.
- No boilerplate was copied into any new field; the export's fields keep their own names.

**`routes.json`: no lines added.**

- The export has no stored route geometry.
- The repo's OSRM response cache has no entry for any of the 43 airport-to-place pairs; I checked all 43 against both the export and the catalog coordinates.
- Building a line would need a new routing request, so I left it out.
- The stored drive minutes and miles from the export are kept and used: fly-and-drive needs only those, and the map shows no route line for these places.

**Already present, unchanged.**

- `nearby.json`: all 55 NZ places were already there from the catalog coordinates.
- `climate.json`: all 55 NZ places were already there.
- `destination-geo.json`: already listed all 43.

**Catalog and batches.** `nz-catalog.json` and the batches are unchanged (the reviewed catalog identity stays separate from the exported published data), so batches remain lossless.

**Test loader.** `src/test/repoRows.ts` now reads the stored `access_type` from bundles. The reviewed access list still wins.

## 3. Tests added

`src/test/nzCoverage.test.ts` checks that:

- all 55 NZ places are present;
- each has coordinates, a climate record and nearby places;
- each gets a decision (with a reason when absent) from every family: fly-and-drive, rv-camping, no-reservation, place page, stored place guides, country and region best-time, and the climate section;
- exported airport and drive values flow through the families;
- stored boilerplate notes never count as a real note;
- itinerary stays gated.

## 4. Before → after (repo data)

| Metric | NZ (55) | AU (162) |
|---|---|---|
| Coordinates | 55 → **55** | 162 → 162 |
| Route line in routes.json | 12 → **12** | 162 → 162 |
| Airport and drive time | 12 → **55** | 162 → 162 |
| Tagline | 12 → **55** | 162 → 162 |
| Permit level | 12 → **55** | 162 → 162 |
| Permit note stored | 12 → **55** | 162 → 162 |
| Permit note that survives the boilerplate filter | 0 → **0** | 0 → 0 |
| Fly-and-drive page exists | 12 → **55** | 162 → 162 |
| RV-camping page exists | 0 → **0** | 0 → 0 |
| No-reservation page exists | 12 → **55** | 162 → 162 |
| No-reservation indexable (real note) | 0 → **0** | 0 → 0 |
| Stored travel plan | 12 → **55** | 162 → 162 |
| Itinerary eligible (≥ 2 real days; stays gated) | 0 → **42** | 0 → 0 |
| Climate section shown | 53 → **53** | 156 → 156 |
| Nearby places | 55 → **55** | 162 → 162 |
| Best-time country page | 1 → **1** | 1 → 1 |
| Best-time region pages | 0 → **0** | 4 → 4 |

**What changed for NZ.**

- The repo now reflects what the database already serves. The live sitemap snapshot of 2026-11-27 had 55 NZ fly-and-drive pages, and the repo now has 55.
- AU is unchanged.
- **Itinerary:** 42 of the 43 imported places have 2 or more real days after filtering. They **stay gated** (`indexable: false`, not in a sitemap, no route).
- **Climate section:** stays at 53, because 2 NZ mountain places sit in grid cells under 600 m.
- **Best time:** the NZ country page already qualified. No NZ region reaches 10 distinct grid cells.

## 5. SEO invariants, link graph and sitemaps

- **SEO invariants:** 0 violations.
- **Link graph:** 26,432 emitted URLs before and after, all resolving to 200 final pages. There are no new 404s or redirects, and `legacyRedirects.test.ts` passes.

**NZ sitemap URLs per family:**

| Family | Before | After | Note |
|---|---|---|---|
| fly-and-drive (repo data only) | 12 | **55** | matches the live snapshot (55) |
| no-reservation (indexable) | 0 | 0 | all stored NZ notes are boilerplate, noindex under the seo-structure-2 rule; the live snapshot listed 45 before that rule |
| rv-camping | 0 | 0 | no stored camping score |
| best-time country page (en/de/fr) | 3 | 3 | unchanged |

**Test-world sitemap total.** It went from 17,594 to **17,551** (−43). Before the import, the test world filled the 43 missing NZ no-reservation notes from live evidence with a fixture note, which counted as indexable. Now the real stored note is used, and the existing rule keeps those pages out of the sitemap.

## 6. Export anomalies

`export-anomalies.csv` lists them; nothing was fixed.

| Issue | Count |
|---|---|
| Stop text shared with another place: plans whose "days" visit neighbouring parks and reuse those parks' stored descriptions (for example Abel Tasman and Kahurangi) | 75 pairs |
| seo_description identical to the tagline | 43 |
| Stored boilerplate in best_season, permit_note, permit_headline and plan day notes (filtered on the site) | 43 each |
| Tagline that only repeats the name | 6 |
| Drive time 0 or more than 6 h | 0 |
| Airport more than 300 km away in a straight line | 0 |
| Drive speed above 70 mph | 0 |

The shared stop text is why the itinerary count (42) must not be read as 42 real itineraries. Many "days" are visits to other places, which is another reason itinerary stays gated.

## JavaScript (production build)

| | old main (before seo-structure-3) | main = seo-structure-4 | seo-structure-5 |
|---|---|---|---|
| index (raw / gzip, bytes) | 2,782,787 / 715,437 | 1,580,311 / 465,928 | 1,580,311 / 465,928 |
| DestinationPageView | 50,501 / 15,708 | 52,814 / 16,341 | 52,814 / 16,341 |
| All JS | 4,606,079 / 1,251,477 | 3,413,535 / 1,006,462 | 3,413,535 / 1,006,462 |

This is a data-only change, so there is no JS difference versus main. The exported text appears in no client file (checked).

## Decisions taken (defaults)

- **No route lines** for the 43 places until a stored route exists. The alternative would be a new OSRM request, which this task does not allow.
- **Catalog left unchanged.** Exported published data lives in completion files.
- **Anomalies reported, not fixed.** The shared and neighbour stop texts, `seo_description` equal to the tagline, and the 6 name-only taglines are left as stored.

## Limitations

- **Shared stop texts** are stored database content. Changing them needs a reviewed content run.
- **No photos:** hero and card photos for the 43 places are not part of the export, so repo checks use fixture image URLs.
