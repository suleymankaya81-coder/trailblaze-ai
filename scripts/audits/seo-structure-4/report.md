# seo-structure-4 report: country and region "Best time to visit … : climate averages" pages

**Branch.** `seo-structure-4`, created from `origin/main` at `20c41cde`. That commit is `main` after the merge of seo-structure-3; it changes only `.env`. I checked first that `4ca861ee` (the seo-structure-3 final commit) is an ancestor of `main`: it is.

**Hard rules kept.** Nothing was merged or published. Nothing was written to the database, no AI model was called, and the service role key was not used. Itinerary, glamping and place-level best-time pages were not touched.

**Verification:**

| Check | Result |
|---|---|
| `tsc --noEmit` | pass |
| vitest | 99 files, 596 tests pass |
| Python pipeline tests | 129 pass |
| `vite build` | pass (route tree regenerated with the 6 new routes) |

## What was built

| Item | Where |
|---|---|
| URLs | `/destinations/<country>/best-time` and `/destinations/<country>/<region>/best-time`, plus `/de/…` and `/fr/…`. These are static segments under the existing hub paths. No place or region is called `best-time` (checked), so the segment cannot collide. |
| Single decision | `areaBestTimeFamily()` in `src/lib/seo/families.ts`. It drives the route (200 or 404), robots, sitemap child `best-time`, country hub, region hub and PlanDeeper links, breadcrumbs, JSON-LD and hreflang. |
| Qualifying list | `src/data/best-time-areas.json` (3 KB, browser-safe), built by `scripts/climate/build_best_time_areas.ts`. A test recomputes it and fails if it drifts. |
| Text and data | `src/lib/climate/areaBestTimeInput.ts` and `areaBestTimePage.ts`, pure functions fed on the server from `climate.json` through `getAreaBestTime` in `climate.functions.ts`. |
| Head | `src/lib/seo/areaBestTimeSeo.ts`. |
| Page | `src/components/destination/AreaBestTimePage.tsx`. |
| Safety valve | `COUNTRY_BEST_TIME_INDEXABLE = true`. When false, pages still answer 200 but are `noindex, follow` and drop out of the sitemap and hreflang. Both states are tested. |

### Rule (unchanged from seo-structure-3) and the uniqueness check

- **Rule:** an area needs at least 10 distinct NASA POWER grid cells. Shared cells count once, and excluded places do not count.
- **Uniqueness:** each page also needs at least 250 unique words derived from its own data, in **every** language.
  - These words are the lead, month-group lines, spread lines, per-region or north/south lines, and daylight and elevation lines.
  - The fixed "how to read" note, labels and attribution are not counted.

**Result:** 35 countries and 46 regions pass the cell rule, and **0 are dropped** by the uniqueness rule. The smallest pages are Belgium and Lithuania at 344 words in English, 330 in German and 390 in French. The largest is the United States: 626, 619 and 707.

### Pages created

| Locale | Countries | Regions | Total |
|---|---|---|---|
| en | 35 | 46 | **81** |
| de | 34 | 42 | **76** |
| fr | 35 | 46 | **81** |
| **All** | | | **238 URLs** |

The 5 German pages that are not created are Canada and its regions Alberta, British Columbia, Ontario and Québec. No German Canada hub exists (Canada is the one untranslated German country), so these pages answer 404 and are never linked.

### Content, from stored or computed facts only

- **Answer first:** the warmest, coolest, driest and wettest months (medians across the area's distinct cells), the daylight range at the median latitude, and the number of places and cells.
- **Monthly table:** median average high and low, the 10th–90th percentile of highs, median rainfall with its 10th–90th percentile range, and daylight. US pages show °C and °F.
- **Data-derived sections:**
  - **Month by month:** three-month groups named by months only, so the text is valid in both hemispheres and never uses season words.
  - **How much places differ:** spread, how many cells agree on the warmest and wettest month, and the range of yearly rainfall.
  - **By region** (country pages) or **North and south** (region pages, a median-latitude split when both halves have at least 3 cells).
  - **Daylight and elevation:** the northernmost and southernmost cells, and the share of cells at 1,200 m or more.
- **How to read these numbers:** these are climate averages, not a recommendation and not a forecast; grid-cell averages; nearby places share values; summits, coasts and valleys differ.
- **Never written:** "best season", or any safety or conditions claim (tested in all three languages).
- **Links:**
  - the 12 most relevant child places (stored scenic score, then name);
  - the country hub and region hub;
  - the country page (from region pages) and the region pages that qualify (from country pages).
- **NASA referencing text:** shown verbatim from the data layer.
- **Languages:** de/fr labels use the existing phrase files and patterns; sentences use the en/de/fr builders. Each language has a render test.

### Head

- **Title:** at most 60 characters, with the area name first and a stored fact where it fits. Example: "Italy Best Time to Visit: Climate Averages, Warmest in July". German: "Italien: Beste Reisezeit & Klimamittelwerte, …". French: "Italie : quand partir, moyennes climatiques …".
- **Description:** 70–160 characters, using the warmest, wettest and driest months.
- **Canonical and hreflang:** self canonical, and reciprocal hreflang with x-default listing only the languages that exist.
- **JSON-LD:** BreadcrumbList plus Article. The Article headline is the visible H1, and `about` is a Country or AdministrativeArea. There is no FAQPage, because the pages have no FAQs.

### Sitemap and links

- **Sitemap:** a new child `/sitemaps/best-time.xml` lists all 238 URLs with hreflang alternates.
  - No `lastmod`: there is no per-page content date, and the climate build date is shared by all pages, which the existing rule drops.
  - The file is listed in the sitemap index.
- **Country and region hubs (en/de/fr):** one link each to their climate page when it exists.
- **PlanDeeper:** every place page gets a single link, to its region's page if that qualifies, otherwise its country's page.

### Tests

- **`seoInvariants.test.ts`** now builds all 238 heads. Result: 0 violations.
- **`linkGraph.test.ts`:** every emitted URL, including the new sitemap child and PlanDeeper links, resolves to a final 200 page. Result: 0 failures.
- **`areaBestTime.test.ts`** covers:
  - the rule and the counts;
  - the countries below the rule answering 404 (CY, LU, ME, MT, SI);
  - list consistency;
  - paths;
  - both safety-valve states;
  - the sitemap having no lastmod;
  - en/de/fr rendering: one H1, answer before the table, NASA text present, no "best season" or safety wording, no NaN/undefined/null, title rules, no FAQPage, x-default present;
  - °F on US pages and the north/south split on region pages.
- **`lazyScript.test.ts`:** `climate.json` is still imported only by `climate.functions.ts`, which is used only by server code (the place data function and the 6 best-time routes).

### JavaScript (production build)

| | main (seo-structure-2 baseline) | seo-structure-3 | seo-structure-4 |
|---|---|---|---|
| index chunk (raw / gzip, bytes) | 2,782,787 / 715,437 | 1,564,643 / 461,296 | 1,580,311 / 465,928 |
| DestinationPageView | 50,501 / 15,708 | 56,184 / 17,983 | 52,814 / 16,341 |
| All JS | 4,606,079 / 1,251,477 | 3,393,618 / 999,632 | 3,413,535 / 1,006,462 |

- **Climate data:** none in any client file (checked by searching the built assets for data-only strings).
- **Page code:** the new page is a 4.3 KB chunk; each route chunk is under 200 bytes.
- **Index growth:** +15.7 KB versus seo-structure-3, from the 3 KB area list plus the shared family and SEO code used by the hub and PlanDeeper links.

## Decisions taken (defaults)

- **URL shape:** a `best-time` segment under the existing hub path. This was the user's example; it is static, so it never collides with a region or place.
- **Uniqueness counts every language:** an area qualifies only if en, de and fr each reach 250 words.
- **Child places:** the stored scenic score first, then name. Places without a score sort last.
- **German Canada:** no pages until a German Canada hub exists.

## Limitations

- **Region names:** stored region names come from the database at request time. Repo-only test runs use slug-derived names (for example "R Zeknes Novads"); the live page uses the stored name.
- **Search Console:** indexing results can only be judged after Google crawls the new sitemap child.
- **US country page:** the country-level US median spans very different climates (January highs from −4.6 to 16.7 °C across cells). The state pages (US regions that qualify) are more useful, and the country page says so through its spread lines.

## What remains

Nothing in scope. The only open step is the owner's normal merge and deploy.
