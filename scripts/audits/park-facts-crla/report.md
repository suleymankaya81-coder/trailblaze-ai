# park-facts-crla — Crater Lake park-facts + a seasonal-fee extractor fix

Branch: `park-facts-crla`, off latest `main` (which already has `park-facts-wave2-data`, PR #42,
merged). Draft PR only. **`PLACE_TRUST_PILOT` is unchanged — Crater Lake is not enabled.** Source: the
uploaded `wave2b-pack.zip`, produced with this repo's own `scripts/park-facts` pipeline; every JSON value
was copied in verbatim, never hand-edited.

## 1. What was merged, verbatim

- `src/data/park-facts/crater-lake-national-park.json` — replaced. It previously had only one parsed fee
  ("Per Person") because its NPS fees page titles seasonal rates as "Private Vehicle (May 22-Oct 31)" /
  "Private Vehicle (Nov 1-May 21)" etc., which the old extractor rejected outright (exact-match against
  `FEE_TITLES`). It now has 5 fee entries (2 seasonal Private Vehicle rates, 2 seasonal Motorcycle rates,
  Per Person) plus the annual pass, and keeps its one campground (Mazama Village Campground, from
  Recreation.gov) unchanged.
- `scripts/park-facts/extract.py` — replaced with the pack's version. Confirmed by diff it is exactly the
  one documented change: the `FEE_TITLES` membership check now strips a trailing `" (...)"` from the
  title before comparing (`re.sub(r"\s*\([^)]*\)\s*$", "", title) not in FEE_TITLES`), so
  `"Private Vehicle (May 22-Oct 31)"` matches `"Private Vehicle"`'s rule — but the **stored label keeps
  the season verbatim**, since the fact itself is still built from the untouched `title` string. Confirmed
  this cannot change extraction for any already-fetched non-seasonal fee title with its own unrelated
  parenthetical (e.g. the test fixture's `"Commercial Van (7-15 seats)"`, which is not in `FEE_TITLES`
  either with or without stripping, so it is excluded exactly as before).
- `scripts/park-facts/coverage.json` — the pack's own `crla` entry replaces the old one. Diffed: only the
  `"fees"` count changed (1 → 5); `campgrounds`, `campground_fields`, `annual_pass`, `entry_statement`,
  `access`, `gaps` and `pages` were already identical.
- `scripts/park-facts/gaps.md`'s "Crater Lake National Park" section and `snapshot.json`'s 3 Crater-Lake
  URLs — **already byte-identical** to the pack's `wave2b.gaps.md` / `wave2b.snapshot.json` content (the
  fee-extraction fix changed no page content, no fetch date, no hash — Crater Lake's pages were already
  fetched and logged during the wave-2 crawl; only the parsing rule changed). No edit was needed or made
  to either file.
- `scripts/park-facts/extract.py`'s README note that **only Crater Lake is included**: the pack also
  re-ran the new rule against every other already-fetched park and found it changed only Mesa Verde's fee
  count (now 6 entries) — but Mesa Verde still has zero campgrounds, so it still fails the gate on
  criterion (d) and was correctly left out of this delivery. No Mesa Verde file was touched.

## 2. Validator results

`python3 scripts/park-facts/test_park_facts.py` — 9/9 pass (synthetic-fixture rule tests, unaffected by
which real files exist).

`npx vitest run src/lib/data/parkFacts.test.ts` — 10/10 pass, including the loop that asserts
`validateParkFacts()` drops zero facts from every stored file: **Crater Lake's new file loses nothing** —
all 5 fee facts, the campground, and the annual pass keep their official `nps.gov`/`recreation.gov`
source and ISO retrieval date.

The only hardcoded list that needed updating was the same test's `PILOT` array (slugs expected to have a
facts file) — extended from 23 to 24 (`crater-lake-national-park` added), same as how `park-facts-wave2-data`
added the previous 13. No assertion was weakened.

## 3. Pilot gate re-run — 24 pass / 37 fail (of 61 place slugs)

Re-ran the real `pilotGateStatusFromFiles` over every place slug in `access-rules.json`.

**24 pass** — the previous 23 (10 enabled pilot parks + 13 wave-2 parks) plus Crater Lake:

```
acadia, arches-national-park, badlands-national-park, big-bend-national-park, bryce-canyon,
canyonlands-national-park, capitol-reef-national-park, crater-lake-national-park,
death-valley-national-park, glacier, grand-canyon, grand-teton, great-smoky-mountains,
haleakala-national-park, joshua-tree, kings-canyon-national-park, mount-rainier, olympic,
rocky-mountain, sequoia-national-park, shenandoah, yellowstone, yosemite, zion
```

**37 fail** — every other slug, unchanged from the previous audit. Confirmed Mesa Verde's status did not
change: still `missing: ["fees", "campground"]` (its improved fee count from the extractor fix is not in
this delivery, and it has no campground regardless). No other park's gate status moved in either
direction — this PR's only gate-affecting change is Crater Lake passing.

## 4. Seasonal fee label rendering (EN/DE/FR)

Crater Lake has **two** "Private Vehicle" fee entries and **two** "Motorcycle" entries, distinguished only
by the season text baked into each one's own `label` value (`"Private Vehicle (May 22-Oct 31)"` vs.
`"Private Vehicle (Nov 1-May 21)"`, etc. — the season is part of the stored fact, never a separate field).
Checked every place a pilot page renders fees from park-facts, by rendering the real components against
the real file:

- **`OfficialInformation.tsx`** (place-page "Official information" fees block): maps over `fees.entries`
  and renders each entry's own `label` + `price` together in one `<li>`. All 5 entries show, each with its
  own season-qualified label — e.g. `"Private Vehicle (May 22-Oct 31)"` next to `"$30.00"`, never a price
  without its season.
- **`FeesFactsLine`** (`ParkFacts.tsx`, used by the fly-and-drive/itinerary/things-to-do guide families):
  text comes from `feesOneLine()`, which joins **every** entry as `"{label} {price}"` pairs — confirmed
  output: `"Private Vehicle (May 22-Oct 31) $30.00 · Private Vehicle (Nov 1-May 21) $20.00 · Motorcycle
  (May 22-Oct 31) $25.00 · Motorcycle (Nov 1-May 21) $15.00 · Per Person $15.00"`. `entries[0]` is read
  elsewhere in this same file only to decide the line's own *label word* ("Parking tags:" vs.
  "Entrance fees:" — a boolean check on `entries[0].label.value`, never used to pick which price to show),
  so that usage was already safe and needed no change.
- **The generated "What does it cost to enter {Park}?" FAQ** (`pilotFaqs.ts`): also built from
  `feesOneLine()`, so it carries the same fully-qualified, all-entries text — confirmed in all three
  locales (the wrapper words translate — "Entrance fees:" / "Eintrittsgebühren:" / "Frais d'entrée :" —
  while the fact values, including every season string, stay verbatim, consistent with the sitewide rule
  that stored official data is never translated).
- **`TripCosts`** (`DestinationPageView.tsx`'s pilot "Your trip budget" card) is the one place that reads
  only `fees.entries[0]` (by design — a compact one-line budget card, not a full fee table). For Crater
  Lake this renders `"Park entrance: Private Vehicle (May 22-Oct 31) $30.00"` — **the season is still
  shown, because it is part of the label text itself**, so this never shows a price without its season
  either. It does mean this one compact card only ever shows the first-listed rate (summer, for Crater
  Lake) and omits the winter/motorcycle rates — a pre-existing "show one example price" simplification,
  unrelated to this change and not a mislabeling risk, so it was left as-is.

**No code change was needed for this requirement** — every surface that displays a fee price already
keeps it paired with its own label (which carries the season), and the one place that only reads a single
entry (`TripCosts`) still shows that entry's full label. Verified directly by rendering
`OfficialInformation`, `FeesFactsLine` and `pilotGeneratedFaqs`'s fee answer against the real Crater Lake
file in en/de/fr.

## 5. Bundle delta

Built production once on this branch's base commit and once with every change in this PR:

- Before: 1,056,854 bytes gzip
- After: 1,056,854 bytes gzip
- **Delta: 0 bytes** — this change is a new server-only JSON file, a Python script (never bundled) and a
  test-file update; no client-facing string or logic changed (fee labels are raw stored data, never
  phrase-table entries, so no DE/FR phrase additions were needed this time).

Checked the built client bundle for the campground name "Mazama Village" (would indicate park-facts
content leaking to the client) — absent, as expected. The slug string `"crater-lake-national-park"` does
appear in `index-*.js`, but only as the pre-existing destination-geo/loop-stop identifier every published
place already carries — present in the baseline build too, unrelated to this change.

## Verification run

- `python3 scripts/park-facts/test_park_facts.py` — 9/9 pass.
- `npx tsc --noEmit` — clean.
- `npx vitest run` (default TZ), `TZ=UTC`, `TZ=Europe/Istanbul` — all green (134 passed, 6 skipped;
  unchanged from `main`, which now also carries the self-skipping `pilot-wave-2-prep` audit script).
- `git status`/`git diff main --stat` confirm `PLACE_TRUST_PILOT` (`src/lib/data/placePilot.ts`) is not
  in the diff.
