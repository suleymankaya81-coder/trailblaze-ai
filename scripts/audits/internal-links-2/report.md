# internal-links-2: applying the agreed internal-link changes

Branch `internal-links-2`, from `origin/main` (which already has `internal-links-1`'s audit merged).
Implements the first 4 of `scripts/audits/internal-links-1/report.md`'s 5 proposals, with the
adjustments the task gave: `/about` stays in the Header (a trust page, deliberately kept prominent),
the duplicate `/affiliate-disclosure` footer link is left as-is, and `NearbyPlaces`/the 150 km cutoff
is untouched (proposal 5 was not part of this task).

**Every number below is modelled, not a Search Console prediction** — same methodology as
`internal-links-1`: `scripts/audits/internal-links-1/extract.test.ts` was re-run against this
branch's code (its own `raw/` output was restored to the committed state afterward with
`git checkout --`, so this change touches nothing under `scripts/audits/internal-links-1/`), and the
"before" figures are read directly from that script's committed output on `origin/main`. Nothing here
is a live database or Search Console read.

## What changed

1. **Header desktop mega-menu + mobile dropdown** (`src/components/site/Header.tsx`): now show the 8
   countries with the most published places (`COUNTRY_DIRECTORY.slice(0, 8)` — `COUNTRY_DIRECTORY` is
   already sorted by `.places` descending in `countryDirectory.ts`, so this is derived from data, not
   hardcoded) plus "All destinations", instead of all 40. Both the desktop mega-menu and the mobile
   dropdown read the same `TOP_COUNTRIES` constant, so they cannot drift apart. The **Footer's full
   A-Z country list is untouched** — every country still has a direct link on every page (via the
   Footer) and is additionally one click from "All destinations" → `/destinations` (which lists all
   40, unmodified) → the country itself, so the "at most 2 clicks" rule holds via two independent
   paths.
2. **Footer "Trip Essentials"** (`Footer.tsx`): now lists only the Gear Shop hub link; the 3 gear guide
   articles were removed. They keep their one link each from the gear hub's own "Buying Guides" grid
   (unchanged, already existed).
3. **`/about` stays in the Header**, unchanged, per this task's explicit instruction (it was *not*
   part of this pass, unlike `internal-links-1`'s proposal 3). The duplicate `/affiliate-disclosure`
   footer link (nav list + the `AffiliateNote` sentence) is also left exactly as it was.
4. **"Popular national parks" block** (`src/components/shared/PopularNationalParks.tsx`, new): one
   short line per park — the park's own name as the link text, then its country and (only when the
   place has a stored one) its stored best-season text, e.g. "Yellowstone — United States · best
   season Late May – September". Renders nothing when the list is empty (same "never a placeholder"
   convention as the rest of the site). Reuses `FEATURED_PARKS`/`resolveFeatured` 100% via the
   existing `getNationalParkIndex()` server function (the same one `/national-park-trip-planner`
   already calls) — no second list, no new resolution logic. Added to:
   - **Home page** (`src/routes/index.tsx`): inside the shared `HomePageView`, so it automatically
     renders on the German and French homepages too (both already reuse `HomePageView`, confirmed by
     reading `de.index.tsx`/`fr.index.tsx`) — each locale's own loader now also calls
     `getNationalParkIndex()`.
   - **`/trip-guides`** (`trip-guides.tsx`): same mechanism; `de.trip-guides.tsx` reuses this file's
     `Page` component directly, so German gets it automatically with no separate edit. (There is no
     `/fr/trip-guides` route at all — confirmed by its absence from `internal-links-1`'s own
     link-graph dump — so no French edit was needed or possible here.)
   - **The US country hub only** (`destinations.$slug.index.tsx`): the loader fetches
     `getNationalParkIndex()` only when `params.slug === "us"`, so no other country pays for the extra
     call and no other country hub shows the block. The German/French country-hub route files
     (`de.destinations.$slug.index.tsx`, `fr.destinations.$slug.index.tsx`) are **separate,
     non-shared** component definitions (confirmed by diffing them against the English file — unlike
     `trip-guides`, they do not reuse one `Page` reference), and the task named only "the US country
     hub," not its German/French siblings, so this pass deliberately left those two files untouched.
     Flagged under **Not done / scope note** below.

## Why each existing test/fixture needed a change

No test anywhere asserted the *old* Header/Footer link counts by number (confirmed: `grep` for
`Footer`/`Header` across `src/test/**` found no matches, and `linkGraph.test.ts` /
`seoInvariants.test.ts` both passed completely unchanged both before and after every edit in this
branch). The only breakage was two **fixture shape** mismatches, not test-logic changes:

- `src/test/fixtures/ux/families/az-guides-en.json` (captured loader data for `/trip-guides`) and
  `src/test/fixtures/ux/families/hub-country-en.json` (captured loader data for the Italy country hub)
  both predate the new `featuredParks` loader field, so rendering them crashed on
  `featuredParks.length` with it `undefined`. Fixed by adding the field to each fixture's stored
  `loaderData`: a realistic 3-park sample (Yellowstone/Yosemite/Banff) for the trip-guides fixture (so
  the two tests that already render it — `familyPages.test.ts`, `partnerLinks.test.ts` — continue to
  exercise the new block too), and an empty array for the Italy country-hub fixture (correct: Italy is
  not the US, so the real loader would also return `[]` for it).

## New tests (`src/test/internalLinks2.test.ts`, 16 tests)

- Footer keeps `/gear`, drops all 3 guide-article links, and still lists every one of the 40
  countries (one link each, i.e. `COUNTRY_DIRECTORY.length` total country links).
- `COUNTRY_DIRECTORY` is confirmed sorted by place count descending (the invariant `slice(0, 8)` relies
  on); the Header's desktop mega-menu is confirmed to show exactly those top 8 country links plus "All
  destinations", and none of the other 32; both the desktop and mobile lists are confirmed to read the
  same `TOP_COUNTRIES` constant (source-grepped, since the mobile dropdown's markup only exists in the
  DOM once its own `open` state is true, which isn't reachable from outside the component in a static
  render); the "≤2 clicks" guarantee is confirmed by source-grepping `destinations.index.tsx`'s
  unmodified full-country-list render.
- `PopularNationalParks` renders nothing for an empty list, and for a populated one renders each
  park's name as the link text (not a bare slug) plus its country/season line, one `<li>` per park.
- **The flagship block is confirmed present in real, full route renders** (via the same
  `familyHarness.renderRoute()` this repo's own UX tests use, not just the standalone component) for
  all 3 pages — home, `/trip-guides`, and the US country hub — each with a 3-sample-park fixture
  producing exactly 3 anchors inside `#popular-national-parks`. The country-hub loader's
  `country === "us"` gate is confirmed by source-grep.
- **`head()` byte-identity**: for each of the 3 touched routes, `head()` is built twice — once with
  `featuredParks: []`, once with the 3-sample-park array — and asserted `toEqual`. Since `head()` never
  reads that field (confirmed by reading each route file), this directly proves the new loader data
  cannot change title/description/canonical/robots/hreflang/JSON-LD for these pages, regardless of what
  `getNationalParkIndex()` ever returns in production.
- The existing `seoInvariants.test.ts` (head/JSON-LD/sitemap for every page family in en/de/fr, built
  from repo data) and `linkGraph.test.ts` (the ~26k-URL graph, every emitted URL still resolving 200)
  both pass with **zero changes to either file**, which is the broader, repo-data-driven version of the
  same byte-identity claim across every other family this task did not touch.

## Before/after inbound (modelled; see methodology note above)

| target | before | after | delta |
|---|---|---|---|
| `/gear/best-cycling-accessories` | 26,434 | 0\* | −26,434 |
| `/gear/7-bikepacking-essentials` | 26,434 | 0\* | −26,434 |
| `/gear/bike-repair-kit-essentials` | 26,434 | 0\* | −26,434 |
| `/gear` (hub) | 32,386 | 32,386 | +0 |
| `/about` | 32,386 | 32,386 | +0 (unchanged by design, rule 3) |
| `/privacy`, `/terms`, `/contact`, `/affiliate-disclosure`, `/data-sources`, `/national-park-trip-planner` | (unchanged) | (unchanged) | +0 |
| `/`, `/destinations`, `/road-trips`, `/trip-guides`, `/fly-and-drive`, `/rv-camping`, `/no-reservation`, `/corridors` | (unchanged) | (unchanged) | +0 |

\* 0 is the sitewide-chrome contribution only (no page links to these 3 URLs anymore from Footer or
Header). Each still gets exactly 1 link from the gear hub's own "Buying Guides" grid (unchanged, 1
source page) — not zero in absolute terms, just no longer inflated by every page on the site.

### Per family

| family | before (modelled) | after (modelled) | delta | before share | after share |
|---|---|---|---|---|---|
| country | 985,391 | 592,527 | **−392,864** | 69.05% | 62.04% |
| gear (hub + 3 guides) | 111,688 | 32,389 | **−79,299** | 7.83% | 3.39% |
| legal (6 pages) | 190,990 | 190,990 | +0 | 13.38% | 20.00%† |
| fly-and-drive / rv-camping / no-reservation | 16,193 each | 16,193 each | +0 | — | — |
| corridors/road-trips | 48,579 | 48,579 | +0 | — | — |
| home | 12,277 | 12,277 | +0 | — | — |
| region | 3,793 | 3,793 | +0 | — | — |
| **place/national_park** | 25,830 | **25,872** | **+42** | 1.81% | 2.71%† |
| **grand total (modelled)** | **1,427,127** | **955,006** | **−472,121 (−33.08%)** | — | — |

† legal's and place/national_park's *share* rose even though their own absolute counts didn't change
(legal) or barely changed (place/national_park) — the denominator shrank by a third, so everything that
wasn't cut becomes a bigger slice. This is the intended effect: link equity is less concentrated in the
country mega-menu and the gear guides, and (slightly) more of what's left points at the site's actual
subject matter.

The +42 for place/national_park: the 16 `FEATURED_PARKS` entries each gain +1 inbound from home and +1
from `/trip-guides` (16 × 2 = 32); the 10 of those 16 that are in the US additionally gain +1 from the
US country hub (+10). 32 + 10 = 42. This is a small slice of the grand total by design — a surgical
addition to 16 specific pages, not a new sitewide mechanism.

These deltas match `internal-links-1`'s own proposal 1 and 2 projections (−392,864 and −79,299)
almost exactly, confirming the implementation delivers what was modelled before any code was written.

## Build, tests and screenshots

- `tsc --noEmit`: clean.
- `vitest run` (full suite) under both `TZ=UTC` and `TZ=Europe/Istanbul`: 935 passed, 4 pre-existing
  skips, identical counts in both — no regressions anywhere else in the suite (up from 919 on
  `origin/main`, the +16 being this task's own new test file).
- `linkGraph.test.ts` and `seoInvariants.test.ts`: pass with **zero changes to either file**.
- `vite build --mode production`, compared against a build of `origin/main` in a disposable
  `git worktree` (same `node_modules`, gzip summed per JS asset): **+374 B (+0.37 KB) total JS**,
  **+476 B (+0.46 KB) index chunk** — both far inside the +10 KB budget. The net change is small
  because this pass mostly *removes* links (32 header country links, 3 footer gear-guide links) while
  the new block is a plain text list with no images.
- **Screenshots** (Header at 375 px and 1280 px, sent to the user): a static render of `Header`+`Footer`
  with the production CSS attached (no live dev server — the loaders now call `getNationalParkIndex()`,
  which needs the same database this sandbox cannot reach, the same constraint every other audit task
  this session has hit). At 1280 px, hovering the "Destinations" nav item shows the mega-menu now
  containing exactly 8 country links (it, de, nl, es, gb, us, ca, au) plus "All destinations" — verified
  by reading the links Playwright found in that menu, not just eyeballing the picture. At 375 px, only
  the closed header is shown: the mobile dropdown's `open` state is pure React state behind an `onClick`
  (unlike the mega-menu, which is CSS `:hover`/`:focus-within` and therefore visible even from a static,
  unhydrated render), so it cannot be toggled without a hydrated page. This is flagged as unverified by
  screenshot; the mobile list is instead proven correct by `internalLinks2.test.ts`'s source-level check
  that both the desktop and mobile lists read the same `TOP_COUNTRIES` constant, so they cannot show
  different countries from each other.

**Side effect discovered while running the full suite**: `scripts/audits/internal-links-1/extract.test.ts`
turns out to run as part of the default `npx vitest run` (it matches the repo's `*.test.ts` glob
regardless of directory — this contradicts a note in `internal-links-1`'s own report, which had
verified a 128-vs-129-file count showing it excluded at the time; that was evidently not reliable).
It writes its own `raw/*.json` output as a side effect every time the full suite runs, which would
silently modify files under `internal-links-1/`'s directory on every `vitest run` unless reverted.
This branch's own `scripts/audits/internal-links-1/` is confirmed byte-identical to `origin/main`
(`git diff --stat origin/main -- scripts/audits/internal-links-1` is empty) — every such side effect
during this task's own test runs was reverted with `git checkout -- scripts/audits/internal-links-1/`
before committing. Flagging this for whoever next touches that file, since it's a pre-existing
housekeeping issue from `internal-links-1`, not something this task was asked to fix.

## Not done / scope notes (flagged, not silently skipped)

- **German and French US-country-hub variants** (`/de/destinations/us`, `/fr/destinations/us`) do not
  get the "Popular national parks" block. The task said "the US country hub" without naming its
  locale variants, and — unlike `/trip-guides` — the country-hub route files are not shared components
  across locales (each is its own duplicated definition), so adding it there would mean editing two
  more, non-trivial files. Left out as a scope decision; easy to add symmetrically later by mirroring
  this branch's edit to `destinations.$slug.index.tsx` in both locale files.
- **Proposal 5 from `internal-links-1`** (relaxing the 150 km `NearbyPlaces` cutoff for the 16
  below-3-inbound places) was explicitly excluded by this task's rule 5 ("Do not change NearbyPlaces or
  the 150 km cutoff") and was not implemented.
- The before/after model inherits every limitation already labelled in `internal-links-1/report.md`
  (Search Console's Internal Links report is sampled/capped and not directly comparable to these
  absolute counts; non-US guide-page counts are likely undercounted in the fixture world). Nothing new
  is unverified here beyond what was already flagged there.
