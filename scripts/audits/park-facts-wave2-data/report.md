# park-facts-wave2-data — 13 sourced park-facts files, gate re-check, campground-label fix

Branch: `park-facts-wave2-data`, off latest `main`. Draft PR only. **`PLACE_TRUST_PILOT` is
unchanged — none of the 13 new parks is enabled.** Source: the uploaded `wave2-pack.zip`, produced with
this repo's own `scripts/park-facts` pipeline; every JSON value was copied in verbatim, never hand-edited.

## 1. What was merged, verbatim

- `src/data/park-facts/<slug>.json` — 13 new files: `badlands-national-park`, `big-bend-national-park`,
  `bryce-canyon`, `canyonlands-national-park`, `capitol-reef-national-park`, `death-valley-national-park`,
  `haleakala-national-park`, `joshua-tree`, `kings-canyon-national-park`, `mount-rainier`, `olympic`,
  `sequoia-national-park`, `shenandoah`. Kings Canyon and Sequoia are two files (each named and
  internally `"slug"`-tagged to match its own filename, as `parkFacts.server.ts`'s loader requires), both
  built from the shared `seki` NPS unit's data.
- `scripts/park-facts/sources.json` — replaced with the pack's version (existing 10 parks byte-identical,
  plus 18 new entries keyed by NPS code; confirmed no key removed, no existing value changed).
- `scripts/park-facts/common.py` — the one documented change: `CAMPGROUND_EXCLUDE` additionally skips
  names matching `backcountry|wilderness|permit|stock|equestrian`. Confirmed none of the existing 10
  parks' stored campground names match the new patterns, so this is a no-op for them unless the pipeline
  is re-run.
- `scripts/park-facts/coverage.json` and `snapshot.json` — additively merged (`wave2.coverage.json`'s 18
  keys and `wave2.snapshot.json`'s 77 keys; confirmed zero key overlap with the existing files before
  merging).
- `scripts/park-facts/gaps.md` — the 18 new per-park sections from `wave2.gaps.md` appended after the
  existing 10 (shared header de-duplicated).
- `scripts/park-facts/WAVE2.md` — the pack's README content, as a committed markdown file (contents,
  not-delivered list and page-text caveats unchanged from the pack).

Not delivered (per the pack's own README, now `WAVE2.md`), and so still missing a `park-facts` file:
`crater-lake-national-park`, `denali-national-park`, `everglades-national-park`,
`hawaii-volcanoes-national-park`, `mesa-verde-national-park`, `redwood-national-and-state-parks`,
`carlsbad-caverns-national-park` — each for a stated, verified reason (unparsed fee table or no
recreation.gov campground listing), not an oversight.

## 2. Validator results

`python3 scripts/park-facts/test_park_facts.py` — 9/9 pass (synthetic-fixture rule tests; unaffected by
which real park-facts files exist, since it doesn't read `src/data/park-facts/*.json` at all).

`npx vitest run src/lib/data/parkFacts.test.ts` — 10/10 pass. The relevant assertion,
**"every stored fact has an official source URL, an ISO retrieval date and an extraction marker;
validation drops nothing"**, loops over all 23 files (old 10 + new 13) and asserts
`allFacts(validated).length === allFacts(raw).length` for each — i.e. **`validateParkFacts()` dropped
zero facts from any of the 13 new files.** Every fact in every new file already has a valid official
`source_url` (`www.nps.gov` or `www.recreation.gov`), an ISO `retrieved_on`, and a recognized
`extraction` marker.

The only hardcoded list that needed updating was this same test's `PILOT` array (the exact slugs expected
to have a facts file) — extended from 10 to 23. No assertion was weakened: the deep Acadia-snapshot
assertions, the "drops nothing" loop, the freshness tests and the no-client-bundle-leakage test
(`A2`) are all unchanged and still pass as-is. No other test in the suite hardcoded the 10-park set.

## 3. Pilot gate re-run — 23 pass / 38 fail (of 61 place slugs)

Re-ran the real `pilotGateStatusFromFiles` over every place slug in `access-rules.json` (60 NPS units;
`seki` splits into `kings-canyon-national-park` + `sequoia-national-park` — 61 place slugs total, one
more than the task's "60 parks" since that count did not separately include the one National Seashore,
`padre-island-national-seashore`, which this audit also covers for completeness).

**23 pass** (10 already in `PLACE_TRUST_PILOT`, + all 13 new ones — confirmed not added to the pilot):

```
acadia, arches-national-park, badlands-national-park, big-bend-national-park, bryce-canyon,
canyonlands-national-park, capitol-reef-national-park, death-valley-national-park, glacier,
grand-canyon, grand-teton, great-smoky-mountains, haleakala-national-park, joshua-tree,
kings-canyon-national-park, mount-rainier, olympic, rocky-mountain, sequoia-national-park,
shenandoah, yellowstone, yosemite, zion
```

**38 fail.** Every failure is missing `fees` and `campground` (no `park-facts/<slug>.json` file); 10 of
the 38 are additionally missing `airport` (fly-in/boat-only exclusions, `needs_review` flags, or — for
`padre-island-national-seashore` — no row at all, since it's a Seashore, not a Park, and was never in
`airport-park.json`'s scope):

| Slug | Missing |
|---|---|
| biscayne-national-park | fees, campground |
| black-canyon-of-the-gunnison | fees, campground |
| carlsbad-caverns-national-park | fees, campground |
| channel-islands-national-park | **airport** (excluded, fly-in/boat-only), fees, campground |
| congaree-national-park | fees, campground |
| crater-lake-national-park | fees, campground |
| cuyahoga-valley-national-park | fees, campground |
| denali-national-park | fees, campground |
| dry-tortugas-national-park | **airport** (excluded, fly-in/boat-only), fees, campground |
| everglades-national-park | fees, campground |
| gates-of-the-arctic-national-park | **airport** (excluded, fly-in/boat-only), fees, campground |
| gateway-arch-national-park | fees, campground |
| glacier-bay-national-park | fees, campground |
| great-basin-national-park | **airport** (needs_review), fees, campground |
| great-sand-dunes-national-park | fees, campground |
| guadalupe-mountains-national-park | fees, campground |
| hawaii-volcanoes-national-park | fees, campground |
| hot-springs-national-park | fees, campground |
| indiana-dunes-national-park | fees, campground |
| isle-royale-national-park | **airport** (excluded, fly-in/boat-only), fees, campground |
| katmai-national-park | **airport** (excluded, fly-in/boat-only), fees, campground |
| kenai-fjords-national-park | fees, campground |
| lake-clark-national-park | **airport** (excluded, fly-in/boat-only), fees, campground |
| lassen-volcanic-national-park | fees, campground |
| mammoth-cave-national-park | fees, campground |
| mesa-verde-national-park | fees, campground |
| new-river-gorge-national-park | fees, campground |
| north-cascades-national-park | fees, campground |
| padre-island-national-seashore | **airport** (no row at all — a National Seashore, out of scope), fees, campground |
| petrified-forest-national-park | **airport** (needs_review), fees, campground |
| pinnacles-national-park | fees, campground |
| saguaro-national-park | fees, campground |
| theodore-roosevelt-national-park | fees, campground |
| voyageurs-national-park | fees, campground |
| white-sands-national-park | fees, campground |
| wind-cave-national-park | fees, campground |
| wrangell-st-elias-national-park | **airport** (needs_review), fees, campground |

(If counted the way the task's own "37" implied — 60 NPS units, not separately counting
`padre-island-national-seashore` as a 61st slug alongside the Kings Canyon/Sequoia split — this is 37 of
60. The table above uses the same per-place-slug counting the gate itself runs on, which gives 38 of 61;
both numbers describe the identical, unchanged set of failing parks.)

## 4. Campground block labelling fix (EN/DE/FR)

Found three places where the pilot page's campground block (sourced from `park-facts`, i.e.
`ParkFactsView.campgrounds`) stated a total count and/or used a vague label, plus one guide page with an
inaccurate source claim — all now read "listed on Recreation.gov" and never state a total:

| File | Before | After |
|---|---|---|
| `InsideThePark.tsx` (compact "Inside the park" box) | `"Campgrounds listed here": {campgrounds.length}.` + a link hardcoded to read "nps.gov" even when it actually pointed at a recreation.gov URL | `"Campgrounds listed on Recreation.gov".` — no count; the mislabelled inline link was removed since the component's own `FactsSourceLine` right below it already shows the correctly host-labelled link(s) (nps.gov and/or recreation.gov, whichever the data actually cites) |
| `OfficialInformation.tsx` ("Official information" section heading) | `<h3>Campgrounds inside the park</h3>` | `<h3>Campgrounds listed on Recreation.gov</h3>` (its `CampgroundFactsTable` child already carries the real source link via `FactsSourceLine`) |
| `ParkFacts.tsx`'s `CampgroundFactsTable` (shared by the destination page and the rv-camping guide) | `"Show all ${view.campgrounds.length} campgrounds"` | `"Show all campgrounds"` — no count |
| `rv-camping.$slug.tsx` (guide page `GuideSection` intro) | `"Campgrounds in the park as listed by the National Park Service and Recreation.gov."` — these campgrounds are, per the pack's own documentation, only ever extracted from the park's Recreation.gov gateway page, never a verified NPS list | `"Campgrounds listed on Recreation.gov."` |

**This fix applies to Yellowstone and every other already-enabled pilot park too**, not just the 13 new
ones — the components are shared, so the old count-stating/mislabelled text was already live for
Yellowstone's 12 campgrounds and Acadia's 4 before this change. Checked: no other campground-count or
mislabelled-source text exists anywhere else in the codebase (`CampgroundFactsTable` has exactly two
production call sites — `OfficialInformation.tsx` and `rv-camping.$slug.tsx` — both fixed).

Why "Recreation.gov" specifically, not "the National Park Service": per `WAVE2.md`'s own caveat (also
true of the original 10 parks, which use the identical extraction pipeline), `campgrounds[]` lists only
campgrounds found on the park's Recreation.gov gateway page — NPS first-come campgrounds not bookable
through Recreation.gov are not included (e.g. Death Valley's list has only Furnace Creek). Saying "the
National Park Service" lists them would overstate what was actually checked; saying a total count would
overstate completeness. Neither claim is supported by the data, so neither is made.

**DE/FR**: added `"Campgrounds listed on Recreation.gov"` / `"Campgrounds listed on Recreation.gov."` /
`"Show all campgrounds"` to both phrase tables. Removed two now-orphaned exact-count phrase entries
(`"Show all 10 campgrounds"`, `"Show all 12 campgrounds"`, `"Campgrounds listed here"`,
`"Campgrounds inside the park"`) — these had already been silently falling back to English for every
pilot park whose campground count wasn't exactly 10 or 12 (e.g. Acadia's 4, Zion's 3), which this fix
also resolves by removing the count from the phrase entirely.

**Tests updated** (never weakened — only the literal count/label text changed, every other assertion in
these tests, including the real campground data length (`toHaveLength(12)`) and ordering checks, is
unchanged): `placeTrustPilot.test.ts` (2 assertions: `"Show all 12 campgrounds"` →
`"Show all campgrounds"` with an added negative check `not.toMatch(/Show all \d+ campgrounds/)`;
`"Campgrounds listed here"` → `"Campgrounds listed on Recreation.gov"` with an added negative check for a
trailing count), `parkFactsPages.test.ts` (one landmark string used to locate the rendered section,
updated to match the new intro text).

## 5. Scope check — no behavior change for non-pilot destination pages

- `PLACE_TRUST_PILOT` is untouched; `isTrustPilot()` returns `false` for all 13 new parks exactly as
  before.
- Every consumer of `dest.parkFacts` on the destination **place page** (`TripCosts`, `FactsChecked`,
  `InsideThePark`, the park-facts half of `OfficialInformation`, the generated title/FAQ pipeline) is
  gated by `pilot`/`isTrustPilot(dest.slug)` in `DestinationPageView.tsx` — confirmed by reading each call
  site. None of the 13 new parks' place pages render any different HTML than before this change.
- Two **pre-existing, non-pilot-gated** consumers of `parkFactsFor()` *do* pick up the 13 new files, by
  design, since they were never pilot-specific: the `/national-park-trip-planner` hub (fee/reservation/
  shuttle one-liners for any park with a facts file, via `nationalParks.functions.ts`/`plannerData.ts`)
  and the `rv-camping`/`fly-and-drive`/`destinations…$guide` guide-family pages (which already showed
  campground/fee/reservation facts for any park with a file — that's the entire point of
  `reservationOneLine`/`feesOneLine`/`CampgroundFactsTable` being "shared by other guide families," per
  `parkFacts.ts`'s own long-standing doc comment). These 13 parks' **guide pages** (not their destination
  place pages) will now show real, sourced campground/fee facts where they previously showed none or a
  generic stored note — an intentional, accurate enrichment of an existing page with real data, not a new
  URL and not trust-pilot behavior leaking anywhere. No new route, no new indexable URL.
- `seoInvariants.test.ts` / `linkGraph.test.ts` pass unchanged (checked individually, not just as part of
  the full suite).

## 6. Bundle delta

Built production once on this branch's base commit and once with every change in this PR, summing gzip
size of every `.output/public/assets/*.js`:

- Before: 1,056,343 bytes gzip
- After: 1,056,403 bytes gzip
- **Delta: +60 bytes gzip** (text-only changes: a handful of new/changed phrase-table strings; no new
  logic, and the 13 new `park-facts/<slug>.json` files are server-only, confirmed not present in any
  built client asset).

## Verification run

- `python3 scripts/park-facts/test_park_facts.py` — 9/9 pass.
- `npx tsc --noEmit` — clean.
- `npx vitest run` (default TZ) — 134 passed, 5 skipped (unchanged file/test counts from `main`).
- `TZ=UTC npx vitest run` — same.
- `TZ=Europe/Istanbul npx vitest run` — same.
- `seoInvariants.test.ts`, `linkGraph.test.ts` — pass, run individually.
- `git status`/`git diff main --stat` confirm `PLACE_TRUST_PILOT` (`src/lib/data/placePilot.ts`) is not in
  the diff.
