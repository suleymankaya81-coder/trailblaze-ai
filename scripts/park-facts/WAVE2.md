# Wave-2 park facts (produced 2026-12-13 with the repo's own scripts/park-facts pipeline)

## Contents

- `src/data/park-facts/<slug>.json` — 13 new files: badlands-national-park, big-bend-national-park,
  bryce-canyon, canyonlands-national-park, capitol-reef-national-park, death-valley-national-park,
  haleakala-national-park, joshua-tree, kings-canyon-national-park, mount-rainier, olympic,
  sequoia-national-park, shenandoah (Sequoia and Kings Canyon share code `seki` and the same campground
  list).
- `scripts/park-facts/sources.json` — existing 10 parks + 18 new entries (fees page + recreation.gov
  recarea id as `"gateway"`).
- `scripts/park-facts/common.py` — ONE change: `CAMPGROUND_EXCLUDE` now also skips names matching
  `backcountry|wilderness|permit|stock|equestrian` (these were permits/horse camps, not drive-up
  campgrounds). Existing 10 park files must be regenerated or diff-checked only if someone re-runs the
  pipeline.
- `scripts/park-facts/wave2.{gaps.md,coverage.json,snapshot.json}` — outputs for the 18 new parks
  (merged into the existing `gaps.md`/`coverage.json`/`snapshot.json`).

## Manual patch (documented)

`shenandoah.json`, Big Meadows Campground: the extracted `rv_limit` was a note about tow vehicles, not a
length limit; it was removed.

## NOT delivered (do not pass the gate; need other sources)

- `crater-lake-national-park`: fees only "Per Person" parsed (seasonal vehicle fee not parsed) — would
  mislead.
- `denali-national-park`, `everglades-national-park`, `hawaii-volcanoes-national-park`,
  `mesa-verde-national-park`, `redwood-national-and-state-parks`: no campgrounds on the recreation.gov
  gateway page (managed by NPS first-come, concessioners or the state) and/or fee table not parsed.
- `carlsbad-caverns-national-park`: no campgrounds.

## Caveats for the page text

- `campgrounds[]` lists only campgrounds listed on the park's recreation.gov gateway page (reservable
  ones). NPS first-come campgrounds are not included (e.g. Death Valley lists only Furnace Creek). The
  campground block must be labelled "Campgrounds listed on Recreation.gov" and link to the NPS
  campground page; never state a total count.
- Campground names are copied as recreation.gov writes them (some carry a suffix such as
  "(Big Bend, TX)").
- `fees.entries` holds Private Vehicle / Motorcycle / Per Person from the NPS fees page; check
  nonresident fee wording separately.
