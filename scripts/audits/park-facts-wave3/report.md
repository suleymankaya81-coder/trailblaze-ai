# park-facts-wave3

Branch: `park-facts-wave3` (from `origin/main` @ `8426bc20`, after PR #46/drive-minutes-check merged).
Adds 11 sourced park-facts files plus a new `fees.no_entrance_pass` schema fact for parks that charge no
entrance fee at all. **No park is added to `PLACE_TRUST_PILOT` in this PR.**

## 1. Pack contents and the merge decision

Unzipped the pack: 11 new `src/data/park-facts/*.json` files (7 paid-entrance, 4 no-entrance-fee), plus
replacement `extract.py`/`common.py`/`sources.json`/`coverage.json`/`snapshot.json`/`gaps.md` and a README
(copied in as `scripts/park-facts/WAVE3.md`).

- **`extract.py`**: purely additive -- one new branch right before the existing "no fee items on the fees
  page" gap, which detects the verbatim sentence `"An entrance pass is not required to access …"` and
  stores it as `no_entrance_pass` instead of treating the page as a gap. Confirmed with a unified diff.
- **`common.py`**: purely additive -- `CAMPGROUND_EXCLUDE` gained `|shelter|playground|maple springs` (New
  River Gorge's picnic shelters, Mammoth Cave's Maple Springs group/horse area); every existing pattern is
  unchanged.
- **`sources.json` / `coverage.json` / `snapshot.json` / `gaps.md`**: the task said to confirm the diff
  "only ADDS entries" before replacing these outright. It does **not** -- all four files are keyed by NPS
  unit code or URL, and all four are missing the **original 10 pilot parks** (acad, arch, glac, grca, grsm,
  grte, romo, yell, yose, zion) that exist in the current `main` versions. This is not something the task's
  own note anticipated (it only flagged `coverage.json`'s `redw` key); it traces to the pack's own
  generation pipeline having been run from a narrower working set that never re-touched those 10 parks'
  entries, not to anything wrong with the *data* for the 11 new or already-delivered parks. **Rather than
  overwrite and silently drop 10 parks' tracked coverage/sources/snapshot/gaps, these four files were
  merged**: every key the pack provides (the 21 new tracking entries plus the pack's updated `redw` and
  `meve` coverage rows -- see below) is taken from the pack, and every key the pack omits is kept from
  `main`, unchanged. `extract.py`/`common.py` were replaced outright (safe: purely additive, verified above).
  - `coverage.json`'s `redw` entry changed exactly as the task described (`gaps` 3→2: redwood's fees page
    now also matches the new no-entrance-pass sentence pattern, though redwood's own JSON file is still
    not delivered -- it's still missing a real campground, per the pack's own README).
  - `coverage.json`'s `meve` (Mesa Verde) entry *also* changed (`fees` 0→6, `annual_pass` false→true,
    `gaps` 3→2) -- the pack's extractor now successfully parses Mesa Verde's 6 fee entries, but its JSON
    file is still withheld (per the README's "NOT delivered" list) because it still has no campground.
    Not called out by the task's own note; surfaced here for completeness.
- `scripts/park-facts/gaps.md` merge: parsed both files into `## Park Name (slug)` sections and merged the
  same way (pack's sections win when present, main's kept otherwise); the one section both files already
  shared with identical content (Crater Lake) is unaffected either way.

No park-facts JSON value was hand-edited.

## 2. Schema change: `fees.no_entrance_pass`

Added `no_entrance_pass?: Fact<string>` to `ParkFees` (`src/lib/data/parkFacts.ts`) -- the verbatim NPS
sentence for a park whose fees page states outright that no entrance pass is needed at all.

- **`validateParkFacts`**: a fees block now validates with `entries: []` **only** when a sourced
  `no_entrance_pass` fact is also present (same `isFact()` check as every other fact -- missing a source
  URL or retrieval date drops it like any other). `entries: []` with no `no_entrance_pass` still produces
  no `fees` block at all, exactly as before this change.
- **`feesOneLine()`**: for a no-entrance-pass park, returns the verbatim sentence as `text` (never an
  empty string, never "$0").
- **`entranceFeeDisplay()`** (the trip-budget "Park entrance" row, pilot pages only): gained a `locale`
  parameter and, for a no-entrance-pass park, returns the localized word for "Free" as the value and the
  verbatim sentence as the note.
- **`pilotFeeKind()`** (`src/lib/data/pilotFacts.ts`): gained a fourth kind, `"no_entrance_pass"` -- kept
  distinct from `"none"` (no fee data at all) since a sourced "no pass needed" fact is real, useful
  information worth stating, not an absence of data.
- **`pilotGate.ts`** criterion (c): `hasFees` is now `entries.length > 0 OR no_entrance_pass` (see §3).
- **Python**: `test_park_facts.py` gained two tests on `extract.py`'s new branch -- a positive case (the
  exact sentence produces `entries: []` + `no_entrance_pass`, no gap) and a negative case (a fee-less page
  *without* that exact sentence is still a gap, so the new branch can't swallow every fee-less page as
  "free"). All 11 tests pass (`python3 -m unittest test_park_facts -v`).
- **TypeScript unit tests** (`src/lib/data/parkFacts.test.ts`, new `describe` block, 7 tests): validates
  with `no_entrance_pass` present; **drops `no_entrance_pass` (and the whole fees block) if it's missing a
  source URL or retrieval date**, same as any other fact; **negative test: empty `entries` and no
  `no_entrance_pass` must still fail** (`fees` is `undefined`, no silent "free" fallback); `feesOneLine`
  returns the sentence verbatim; `entranceFeeDisplay` returns "Free"/"Kostenlos"/"Gratuit"; a per-person-only
  park (Guadalupe Mountains) gets a sensible non-crashing row; a seasonal-fee park (Lassen) groups both
  season prices into a range exactly like Crater Lake.

## 3. Pilot gate re-run (61 slugs)

`scripts/audits/park-facts-wave3/audit.test.ts` (read-only; `RUN_PARK_FACTS_WAVE3=1 npx vitest run
scripts/audits/park-facts-wave3/audit.test.ts`) re-runs `pilotGateStatusFromFiles` over every slug.

**Result: 35 pass — exactly 24 (previously passing) + 11 (every wave-3 candidate). No difference from the
task's expectation.** All 11 wave-3 parks pass with `missing: []`, their fee criterion satisfied either by
real entries (7 parks) or by the new `no_entrance_pass` fact (4 parks: congaree-national-park,
hot-springs-national-park, mammoth-cave-national-park, wind-cave-national-park).

## 4. Rendering fixes found and applied

Auditing the 4 no-entrance-pass parks against every place that reads `fees.entries` surfaced two real bugs
*already live in production* (these parks' destination/guide pages exist today, independent of
`PLACE_TRUST_PILOT`) that this PR fixes:

1. **Crash risk**: `FeesFactsLine` (`src/components/guides/ParkFacts.tsx`, rendered on every US park's
   "things to do" guide page) read `view.fees!.entries[0].label.value` directly to decide the "Parking
   tags:" vs "Entrance fees:" label. For any of the 4 no-entrance-pass parks this throws (`entries` is
   `[]`). Fixed: the check is now `hasEntries && /^Parking tag/.test(...)`, and a third label
   ("No entrance fee:") is used when `entries` is empty.
2. **Silently empty section**: `OfficialInformation` (the "Official information" section on every US park
   page, not pilot-gated) renders an "Entrance fees & passes" heading whenever `local.fees` is truthy --
   which is true for a no-entrance-pass park even with zero entries, producing a heading over an empty
   list (reads as missing data). Fixed: added a list row for `no_entrance_pass` (label "No entrance fee:",
   the verbatim sentence as the value) so the section always shows something true instead of nothing.

Both were verified by rendering `OfficialInformation` for Congaree directly (`parkFactsFor` +
`renderToStaticMarkup`): the fees block now reads `No entrance fee: An entrance pass is not required to
access Congaree National Park.` instead of an empty `<ul>`.

**The trip-budget card never totals costs** (`TripCosts`'s own copy: "Costs you can check, item by item. No
total is estimated.") -- so the task's "count as $0 in the total only if the card already totals" is
inapplicable; there is no total to affect.

**The `/no-reservation` access table** is driven entirely by `access-rules.json`'s own `park_entry` rule
(e.g. Congaree's is `none_listed` -- "not stated"), which has nothing to do with the fees schema. Confirmed
unaffected: it already renders correctly for all 4 no-entrance-pass parks before and after this change.

**Campground display name** (not applied, per the task): `displayCampgroundName()` already strips
Theodore Roosevelt's `"(ND)"` suffix correctly. `"Black Canyon Of The Gunnison North Rim Campground"` has
no suffix to strip -- the oddity is recreation.gov's own Title Case ("Of The" instead of "of the"), not a
suffix. A cosmetic-only fix, were it wanted: lowercase the words "of", "the", "in", "on", "a" when they are
not the first word (e.g. via a small `fixArticleCase()` display helper, same display-only pattern as
`displayCampgroundName`). **Suggested, not applied**, per the task.

## 5. Title/description audit (11 new parks, EN/DE/FR)

Same audit script previews the title/description candidate builder (mirrored read-only, since none of
these 11 are in `PLACE_TRUST_PILOT`) for all 11 parks × 3 locales = 33 pairs.

| Check | Result |
|---|---|
| Title ≤ 60, description 70–160 chars | ✅ all 33 pairs within bounds |
| "no entrance fee" / "keine Eintrittsgebühr" / "pas de frais d'entrée" clause for the 4 free parks, never "entrance fees" | ✅ `pilotFeeKind` correctly returns `no_entrance_pass` for congaree, hot-springs, mammoth-cave, wind-cave; `feeWord()` emits the new clause, never the entrance-fee one |
| "entrance fees" clause for the 7 paid parks | ✅ |
| "Car & RV" only when sourced RV data exists | ✅ only great-sand-dunes-national-park and wind-cave-national-park have `hasRvRental: true` (sourced RV/campground-length facts); the other 9 show "Car" only |
| "in-park lodges" only with sourced lodging | ✅ none of the 11 have sourced lodging -- never appears |
| No leftover English in DE/FR beyond airport proper names | ✅ (same precedent as the original 10 and pilot-wave-2's 14 -- official airport names are not translated) |

**No clause not backed by data was found.** Full 33-pair table is in `dump.json`'s `wave3Candidates[].byLocale`.

## 6. Render samples: Congaree, Mammoth Cave, Lassen, Guadalupe (en/de/fr)

Built from the real production functions (`feesOneLine`, `entranceFeeDisplay`, `pilotGeneratedFaqs`); full
output in `dump.json`'s `samples[]`.

### Congaree / Mammoth Cave (no_entrance_pass)

| | en | de | fr |
|---|---|---|---|
| Fee line (`feesOneLine`) | An entrance pass is not required to access Congaree National Park. | *(same, verbatim)* | *(same, verbatim)* |
| Budget row (`entranceFeeDisplay`) | `{value: "Free", note: "An entrance pass is not required to access Congaree National Park."}` | `{value: "Kostenlos", note: "…"}` | `{value: "Gratuit", note: "…"}` |
| FAQ "cost to enter" | No entrance fee. NPS states: "An entrance pass is not required to access Congaree National Park." | Keine Eintrittsgebühr. Der NPS gibt an: "…" (NPS, Englisch) | Pas de frais d'entrée. Le NPS indique : "…" (NPS, anglais) |

Mammoth Cave is identical in shape with its own park name substituted.

### Lassen Volcanic (seasonal fee, like Crater Lake)

- Budget row: `{value: "$10.00–$30.00", note: "Private Vehicle (Apr 16-Nov 30): $30.00 · Private Vehicle (Dec 1-Apr 15): $10.00"}` -- grouped correctly, the same `entranceFeeDisplay` season-grouping logic built for Crater Lake in pilot-wave-2.
- FAQ "cost to enter" (en): `Entrance fees: Private Vehicle (Apr 16-Nov 30) $30.00 · Private Vehicle (Dec 1-Apr 15) $10.00 · Motorcycle (Apr 16-Nov 30) $25.00 · Motorcycle (Dec 1-Apr 15) $10.00 · Per Person (Apr 16-Nov 30) $15.00 · Per Person (Dec 1-Apr 15) $10.00. Annual park pass: $55.00.` -- full breakdown via `feesOneLine`, unaffected by the season grouping (that function always lists every entry).

### Guadalupe Mountains (per-person fee only, no vehicle entry)

- Budget row: `{value: "Per Person $10.00", note: "An entrance fee of $10 per person (16 years of age and older) is required; …"}` -- `entranceFeeDisplay` falls back to the first entry when no "Private Vehicle" category exists (same fallback built for Great Smoky Mountains' parking tag in pilot-wave-2), rendering sensibly rather than crashing or showing nothing.
- FAQ "cost to enter" (en): `Entrance fees: Per Person $10.00. Annual park pass: $35.00.`

## 7. Verification

- `python3 -m unittest test_park_facts -v` -- 11/11 pass (9 existing + 2 new).
- `npx tsc --noEmit` -- clean.
- `npx vitest run` (default TZ), `TZ=UTC`, `TZ=Europe/Istanbul` -- all three identical: **134 test files
  passed, 9 skipped (143 -- the new self-skipping audit script added this task); 1070 tests passed, 9
  skipped (1079)**. Only `parkFacts.test.ts`'s hardcoded file list was updated for the 11 new files; no
  other existing test needed a change.
- `npx vitest run src/test/seoInvariants.test.ts src/test/linkGraph.test.ts` -- both pass (6/6). These 11
  slugs already have published destination pages (confirmed via `destination-geo.json` and the pack's own
  CSV `status: published` rows) -- this PR adds data to existing pages, no new or removed URLs, so the
  sitemap is unaffected.
- `PLACE_TRUST_PILOT` (`src/lib/data/placePilot.ts`) -- untouched; still exactly the 24 slugs from
  pilot-wave-2.

## Bundle delta

Client JS (`.output/public/assets/*.js`), gzip, `main` vs this branch:

| | main | park-facts-wave3 | delta |
|---|---|---|---|
| All client JS, gzip | 1,026,609 bytes | 1,026,809 bytes | **+200 bytes** |

The small delta is the `no_entrance_pass` branches in `entranceFeeDisplay`/`feesOneLine`/`pilotFeeKind`/
`feeWord`, the `FeesFactsLine`/`OfficialInformation` fixes, and a handful of new phrase-table entries --
no new components, no new dependencies.

## Summary

- 11 park-facts files added (7 paid, 4 no-entrance-fee); `sources.json`/`coverage.json`/`snapshot.json`/
  `gaps.md` merged rather than blind-replaced after finding they'd have dropped the original 10 pilot
  parks' tracking entries.
- New schema fact `fees.no_entrance_pass`, threaded through validation, the fee line, the trip-budget row,
  the FAQ, `pilotFeeKind`/`pilotSearchText`'s fee clause, and the Python extractor + its tests, with a
  negative test guarding against a silent "free" fallback.
- Gate re-run: 35/61 pass, exactly as expected.
- Found and fixed two real rendering bugs the new no-entrance-fee data would have hit immediately on
  existing (non-pilot) production pages: a crash in `FeesFactsLine` and a silently-empty fees section in
  `OfficialInformation`.
- Title/description audit: 33 pairs, all clean, no clause not backed by data.
- Render samples for Congaree, Mammoth Cave, Lassen, Guadalupe all read sensibly in en/de/fr.
- `PLACE_TRUST_PILOT` untouched; bundle delta +200 bytes gzip.
