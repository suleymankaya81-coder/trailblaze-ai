# park-facts-wave3c

Branch: `park-facts-wave3c` (from `origin/main` @ `1aaf3644`, after PR #48/pilot-wave-3 merged — main now
has all 35 wave-1/2/3 parks enabled in `PLACE_TRUST_PILOT`).

Scope: add park-facts for 3 parks (Denali, Everglades, Mesa Verde) whose campgrounds come from plain NPS
camping pages rather than Recreation.gov gateway listings (the exact 3 `park-facts-wave3` flagged as "not
delivered" for lacking a Recreation.gov campground). **No park is enabled in `PLACE_TRUST_PILOT` by this
PR.**

## 0. Task premise check — no existing files to diff

Step 1 asked to "replace `src/data/park-facts/{denali,everglades,mesa-verde}-national-park.json` with the
pack's versions" and "first diff each against the current file." **None of the three files existed in the
repo before this task** — `src/data/park-facts/` had exactly 35 files (one per currently-enabled pilot
park) and none named `denali-national-park.json`, `everglades-national-park.json` or
`mesa-verde-national-park.json`. This matches `WAVE3.md`'s own "NOT delivered" list, which named
`dena, ever, meve` among the parks that park-facts-wave3 could not ship (no Recreation.gov campground on
their gateway page at the time).

**Reported, not invented**: there was nothing to diff. The pack's three files were copied in directly as
the first JSON for these slugs. The pack's README (now `scripts/park-facts/WAVE3C.md`) confirms this is
by design: "campgrounds from NPS camping pages for 3 parks that have no Recreation.gov campgrounds,"
with the other fields (`fees`, `access`, `reservations`, `sources`) stated to be "the extractor output of
2026-12-15, unchanged." Each pack file's `fees`/`access`/`reservations`/`sources` blocks were inspected
and are internally consistent with that claim (well-formed `Fact<T>` shapes, `www.nps.gov` source URLs,
`retrieved_on: "2026-12-13"` matching the stated extractor run date) — nothing to flag or swap out.

`scripts/park-facts/sources.json` already had `dena`/`ever`/`meve` entries (with a `fees` page role only,
from park-facts-wave3's earlier attempt); each gained a `campgrounds` page role pointing at the actual NPS
camping page now used, so the source registry matches what was really fetched.

## 1. ParkCampground schema: campgrounds with only `id` + `name` + `official_url`

**The TS type was already correct** — `ParkCampground.official_url` was already optional, and `name` is
the only required field, so these NPS-page campgrounds (no `sites`, `season`, `hookups`,
`reservation_system`, `reservation_window`, `rv_limit`, `dump_station`) already satisfy the type.

**`validateParkFacts()` had a real bug**, found by this task: its campground filter required "at least one
traveler fact beyond its name," but explicitly *excluded* `official_url` from counting toward that
("`k !== "name" && k !== "official_url"`"). A campground with only `name` + `official_url` — exactly what
Denali/Everglades/Mesa Verde have — was silently dropped to an empty `campgrounds: []`, which would also
have **failed the pilot gate's campground criterion** (criterion d), since the gate reads the *validated*
`ParkFactsView.campgrounds.length`.

**Fix**: `official_url` now counts toward "at least one fact beyond name" (`src/lib/data/parkFacts.ts`,
`validateParkFacts`'s campground filter). A bare name with *no* link and nothing else is still dropped —
there is nothing useful to show. No Python-side change was needed: `extract.py`'s `recgov_campground()`
never enforced this rule in the first place (it already always includes `official_url` + `name`
regardless of what else it finds), so the bug was TS-only.

**Tests added** (`src/lib/data/parkFacts.test.ts`, new `park-facts-wave3c` describe block, 7 tests):
- a campground with only `name` + `official_url` validates, for all 3 real parks (positive)
- a campground with only a bare `name` (no `official_url`, no other fact) is still dropped (negative —
  this exact case was already covered by an existing pilot-wave-1 test on Acadia; a new one was added
  using Denali's own data for this task's specific scenario)
- an `official_url` that fails `isOfficialUrl` still drops the campground (negative)
- `campgroundSourceKind`/`campgroundHeading` tests — see §2
- `hasSourcedRvData` is `false` for all 3 parks (no `rv_limit` anywhere) and `true` for a park that has one
  — see §3

## 2. Source-aware campground heading — and a bug this surfaced on Yellowstone, already live

The task asked for a 3-way label: "Campgrounds listed on Recreation.gov" when every campground's own
source is recreation.gov (unchanged, the original behavior), "Campgrounds listed by the National Park
Service" when every one is nps.gov (new — Denali/Everglades/Mesa Verde), or a neutral "Campgrounds" when a
park mixes both, with each row linking to its own real source (already true — `CampgroundRows` in
`ParkFacts.tsx` always links each campground to its own `official_url`).

Added `campgroundSourceKind()` and `campgroundHeading()` to `src/lib/data/parkFacts.ts`, keyed off each
campground's own `name.source_url` host (always present — `name` is the one required fact). Wired into
every render site the task named:

- `OfficialInformation.tsx` — the "Entrance fees & passes" sibling section's `<h3>`
- `InsideThePark.tsx` — the compact "Campgrounds listed on Recreation.gov." summary line (also fixed its
  `campgroundPage` source-link lookup, which read only `c.season?.source_url` — always `undefined` for
  these 3 parks' season-less campgrounds — to fall back to `c.official_url?.value`)
- `rv-camping.$slug.tsx` — the `GuideSection` `intro` sentence ("Campgrounds listed on Recreation.gov.")
- `ParkFacts.tsx`'s per-row "N sites listed on Recreation.gov/nps.gov" label was already source-aware
  (keyed off `c.sites.source_url`) and needed no change — it simply never fires for these 3 parks, since
  none of their campgrounds have a `sites` fact at all.

**Found while testing: Yellowstone — already enabled, already live — is a real mixed-source park.** Its
`park-facts/yellowstone.json` has 10 recreation.gov-sourced campgrounds plus 2 nps.gov-sourced ones (Norris
and Pebble Creek, added by an earlier task). Before this fix, every render site above unconditionally said
"Campgrounds listed on Recreation.gov" for Yellowstone too — technically wrong for 2 of its 12 listed
campgrounds. This is now corrected: Yellowstone's `campgroundHeading()` returns the neutral "Campgrounds"
(mixed), not a Recreation.gov claim. **One existing test asserted the old, inaccurate text** —
`src/test/placeTrustPilot.test.ts`'s "includes Norris and Pebble Creek…" test — and was updated to assert
the corrected label (and to keep checking that no total count is stated).

New DE/FR phrase entries (`phrases.de.ts` / `phrases.fr.ts`): "Campgrounds listed by the National Park
Service" / "…Service." and "Campgrounds." (the bare "Campgrounds" EN heading already had a DE entry from
an unrelated earlier phrase; the new FR entries and the DE "Campgrounds." entry are genuinely new — checked
for duplicates before adding, per `phrasesIntegrity.test.ts`'s own concern).

## 3. No "undefined", "0 sites" or RV wording for season/sites/hookups-less parks

Rendered `OfficialInformation`, `InsideThePark` and `CampgroundFactsTable` for Denali, Everglades, Mesa
Verde (and Yellowstone, for the mixed-heading check) directly. Every missing field already falls back to
an em dash ("—") in `CampgroundRows` (`show()`'s existing `f ? String(f.value) : null` pattern, used by
every cell) — confirmed no `undefined`, `NaN` or "0 sites" string anywhere in the rendered HTML for all 4
parks (one literal "310 sites" substring in Yellowstone's real data briefly looked like a false match for
a naive "0 sites" check and was confirmed to be exactly that — a false positive, not a bug).

RV/"Car & RV" pilot wording: `hasSourcedRvData()` already correctly returns `false` when no campground has
a sourced `rv_limit` fact — true for all 3 new parks, confirmed by a new test (§1) and by the title preview
(§4, `hasRvRental: false` for all 3; every title says "Car", never "Car & RV").

## 4. Gate re-run (`scripts/audits/park-facts-wave3c/gate.test.ts`, `RUN_PARK_FACTS_WAVE3C_GATE=1`)

**Result: 38/61 pass — exactly the expected 35 (all of waves 1-3, currently enabled) + 3 (Denali,
Everglades, Mesa Verde). No difference from the task's expectation.** All three pass every criterion
cleanly (`missing: []`) — this would have failed criterion (d) (campground) before §1's validator fix, so
the fix was load-bearing for the gate result, not just for rendering. Full dump in `gate-dump.json`.

## 5. Preview: title/description (all 3, en/de/fr) and campground/fee/budget renders

`scripts/audits/park-facts-wave3c/audit.test.ts` (`RUN_PARK_FACTS_WAVE3C=1`) mirrors `placePilot.ts`'s
private title/description candidate builders exactly — the same pattern `pilot-wave-2-prep/audit.test.ts`
used to preview wave-2 candidates before they were enabled, since `pilotSearchText()` itself refuses any
slug not already in `PLACE_TRUST_PILOT` (correctly true for all 3 here). The mirror is test-only, never
imported by production code, and changes nothing there.

### Title/description preview (EN; full en/de/fr in `dump.json`)

| Park | Title (len) | Description (len) | feeKind | hasRvRental |
|---|---|---|---|---|
| Denali | `Denali Trip Planner: FAI Airport, Car, Map` (42) | `Nearest airport: Fairbanks International (FAI) for Denali: route map, car rental, park campgrounds and entrance fees.` (117) | entrance | false |
| Everglades | `Everglades Trip Planner: MIA Airport, Car, Map` (46) | `Nearest airport: Miami International Airport (MIA) for Everglades: route map, car rental, park campgrounds and entrance fees.` (125) | entrance | false |
| Mesa Verde | `Mesa Verde Trip Planner: CEZ Airport, Car, Map` (46) | `Nearest airport: Cortez Municipal Airport (CEZ) for Mesa Verde: route map, car rental, park campgrounds and entrance fees.` (122) | entrance | false |

All 3 within the 60/70–160 bounds; all correctly say "Car" (never "RV") and "entrance fees" (all 3 have
real priced entries, not a no-entrance-pass sentence).

### Campground block render (Denali, Everglades)

Both render cleanly: `OfficialInformation`'s campgrounds `<h3>` reads **"Campgrounds listed by the National
Park Service"** (not Recreation.gov); `InsideThePark`'s summary line matches; neither contains a
Recreation.gov claim (`containsRecreationGovClaim: false`) or an `undefined`/`NaN` token
(`containsUndefinedOrNaN: false`). Campground names, as `displayCampgroundName()` leaves them (no
parenthetical/hyphen suffix to strip — these are already clean NPS page headings):

- Denali (6): Riley Creek, Savage River, Sanctuary River, Teklanika River, Igloo Creek, Wonder Lake
  Campground
- Everglades (2): Flamingo Campground, Long Pine Key Campground

### Fee line + budget row (Denali: person-only; Mesa Verde: seasonal)

| | Denali (person-only fee, no vehicle category) | Mesa Verde (seasonal) |
|---|---|---|
| Fee line | `Per Person $15.00 (annual pass $45.00)` | `Private Vehicle (May 1-Oct 31) $30.00 · Motorcycle (May 1-Oct 31) $25.00 · Private Vehicle (Nov 1-Apr 30) $20.00 · Motorcycle (Nov 1-Apr 30) $15.00 · Per Person (May 1-Oct 31) $15.00 · Per Person (Nov 1-Apr 30) $15.00 (annual pass $55.00)` |
| Budget row (en) | value `Per Person $15.00` / note: *"Denali charges an entrance fee year-round. Youth age 15 or younger are free. For people age 16 or older, the $15 entrance fee provides a 7-day entrance permit. Be prepared to show your receipt or pass (digital or physical) if requested by park staff."* | value `$20.00–$30.00` / note: *"Private Vehicle (May 1-Oct 31): $30.00 · Private Vehicle (Nov 1-Apr 30): $20.00"* |
| FAQ "cost to enter" (en, preview) | `Entrance fees: Per Person $15.00. Annual park pass: $45.00.` | `Entrance fees: Private Vehicle (May 1-Oct 31) $30.00 · … Per Person (Nov 1-Apr 30) $15.00. Annual park pass: $55.00.` |

Denali's budget row correctly falls back from "Private Vehicle" to the first real entry (`entranceFeeDisplay`'s
existing fallback, same mechanism Guadalupe Mountains and Great Smoky Mountains already use for
non-vehicle fee structures) — no invented vehicle fee. Mesa Verde's two seasonal "Private Vehicle" entries
group into a `$20.00–$30.00` range with both season prices broken out in the note, same mechanism as
Crater Lake and Lassen Volcanic.

Full en/de/fr output for both (budget row per locale) is in `dump.json`'s `feeRenders`.

## 6. Verification

- `npx tsc --noEmit` — clean.
- `npx vitest run` (default), `TZ=UTC`, `TZ=Europe/Istanbul` — all three identical: **134 test files
  passed, 13 skipped (147); 1096 tests passed, 13 skipped (1109)**. The two new self-skipping audit
  scripts in this task are among the skipped files on a bare run.
- `npx vitest run src/test/seoInvariants.test.ts src/test/linkGraph.test.ts` — both pass (6/6). No park is
  enabled, so the URL set and sitemap are provably unaffected.
- `python3 -m unittest test_park_facts` (from `scripts/park-facts/`) — **18/18 pass**, unchanged from
  before this task (no Python-side rule needed changing — see §1).
- One pre-existing test needed updating for the Yellowstone mixed-source fix (§2):
  `src/test/placeTrustPilot.test.ts`'s "includes Norris and Pebble Creek…" test.

## Bundle delta

Client JS (`.output/public/assets/*.js`), gzip, `main` (`1aaf3644`) vs this branch, isolating the four
bundle-affecting source files (`parkFacts.ts`, `OfficialInformation.tsx`, `InsideThePark.tsx`,
`rv-camping.$slug.tsx`) to their `origin/main` versions and rebuilding:

| | main | park-facts-wave3c | delta |
|---|---|---|---|
| All client JS, gzip | 1,027,086 bytes | 1,027,283 bytes | **+197 bytes** |

The delta is the small amount of new logic (`campgroundSourceKind`/`campgroundHeading`, the
`campgroundPage` fallback, the source-aware heading calls at each render site) — no new park is enabled
(no new `PLACE_TRUST_PILOT` string literals), no new dependencies, no per-visit cost.

## Summary

- §0: the task's premise ("diff against the current file") didn't hold — no file existed for these 3 slugs
  before this task; reported, pack files copied in directly, `sources.json` gained their `campgrounds`
  page role.
- §1: found and fixed a real `validateParkFacts()` bug — `official_url` wasn't counted as "a fact beyond
  name," silently emptying these 3 parks' campgrounds (and failing the gate's campground criterion).
  ParkCampground's TS type already allowed this shape; no Python-side change needed. 7 new tests.
- §2: added source-aware `campgroundHeading()`/`campgroundSourceKind()`, wired into every render site the
  task named — and found + fixed the same mislabeling already live on Yellowstone (a real mixed-source
  park), updating the one pre-existing test that asserted the old, inaccurate text.
- §3: confirmed no "undefined"/"0 sites"/empty-line rendering and no RV wording for season/sites/hookups-less
  parks, across all 4 affected parks.
- §4: gate re-run, 38/61 — exactly as expected, no difference.
- §5: title/description preview (all 3, en/de/fr, mirror-only, never enabling), campground block render
  (Denali, Everglades), fee line + budget row (Denali person-only; Mesa Verde seasonal) — all read
  sensibly, no invented data.
- §6: typecheck clean; full vitest green in all 3 timezones (1096/1096); seoInvariants/linkGraph green;
  18/18 Python tests; bundle delta +197 bytes gzip.
- **No park enabled in `PLACE_TRUST_PILOT` by this PR**, as instructed.
