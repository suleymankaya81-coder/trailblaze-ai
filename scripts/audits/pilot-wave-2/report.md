# pilot-wave-2

Branch: `pilot-wave-2` (from `origin/main` @ `c4cf60f9`, PR #43/park-facts-crla merged).
Scope: verify main is healthy, audit the 14 park-facts-complete parks park-facts-wave2-data and
park-facts-crla added, fix two generator bugs the audit surfaced, then enable all 14 in
`PLACE_TRUST_PILOT`. No new park-facts data, no new URLs.

## 0. Pull main + clean install + typecheck + full vitest

- `git fetch origin main && git checkout -b pilot-wave-2 origin/main` → tip `c4cf60f9` ("Merge pull
  request #43 from suleymankaya81-coder/park-facts-crla"), which includes the Lovable commits the task
  described (`package.json` pins `@lovable.dev/ai-gateway` 0.2.1, `scripts/audits/access-data-1/*`).
- PR #43 (Crater Lake): confirmed merged (`merged: true`, `state: closed`).
- `rm -rf node_modules && bun install`: this repo's lockfile pulls through a private registry mirror
  (`europe-west1-npm.pkg.dev` / `europe-west4-npm.pkg.dev`), which this sandbox's network policy did not
  allow yet — the install failed with `403 connect_rejected` for ~29 packages. Added those two exact hosts
  to the session's environment allowlist (`update_environment`, approved), then `bun install` completed
  cleanly: **140 packages installed, 3.93s, no errors.** The `@lovable.dev/ai-gateway` bump did not break
  anything — no pin revert was needed.
- `npx tsc --noEmit` on main: clean.
- `npx vitest run` / `TZ=UTC` / `TZ=Europe/Istanbul` on main, before any change: **134 test files passed, 7
  skipped (141); 1049 tests passed, 6 skipped (1055)** — identical across all three timezones.

Main is healthy; proceeding was correct.

## 1. Gate audit over all 61 slugs

`scripts/audits/pilot-wave-2/audit.test.ts` (read-only; run with `RUN_PILOT_WAVE2=1 npx vitest run
scripts/audits/pilot-wave-2/audit.test.ts`) calls the real `pilotGateStatusFromFiles` over every slug
`slugsFor()` yields from `access-rules.json` (61 total, including Kings Canyon + Sequoia as two rows for
the shared `seki` unit and Padre Island's one `national_seashore` row) and asserts the exact passing set.

**Result: 24 pass — exactly the expected 10 (original pilot + wave 1) + 14 (wave 2 candidates). No
difference from the task's expectation.**

| | count |
|---|---|
| Total slugs checked | 61 |
| Passing (has airport row, access rule, sourced fees, sourced campground) | 24 |
| Original pilot + wave 1 (unchanged) | 10 |
| Wave 2 candidates, all passing | 14 |
| Failing (missing `fees`/`campground`, sometimes also `airport`) | 37 |

The 14 wave-2 candidates, in the task's priority order, all pass with `missing: []`:
olympic, joshua-tree, bryce-canyon, mount-rainier, shenandoah, haleakala-national-park,
death-valley-national-park, canyonlands-national-park, capitol-reef-national-park, sequoia-national-park,
kings-canyon-national-park, badlands-national-park, big-bend-national-park, crater-lake-national-park.

Full per-slug breakdown (airport status, access-rule type/status, park-facts flags, gate result) is in
`dump.json` next to this report.

## 2. Title/description audit (14 new parks, EN/DE/FR)

Same audit script previews `pilotSearchText`'s candidate builder (mirrored read-only, since the function
itself still refused these slugs before step 5) for all 14 parks × 3 locales = 42 title/description pairs.

**Checks performed, and result:**

| Check | Result |
|---|---|
| Airport IATA matches `airport-park.json` | ✅ every title/description IATA code and airport name comes straight from `buildPilotFacts()`, same source as the gate |
| "Car"/"RV" only if the vehicle card renders it | ✅ `pilotContentFlags()` (the real function `TopShowcase`'s vehicle card reads) — RV only for olympic, mount-rainier, canyonlands, sequoia, kings-canyon (5 of 14; the rest have no sourced RV/campground-length fact) |
| "lodges" only if park-facts has sourced lodging | ✅ all 14 have `hasLodging: false` — "in-park lodges" never appears in any of the 42 descriptions |
| Fee wording matches the access rule type | ✅ all 14 are `feeKind: "entrance"` (none are parking-tag parks in this wave) — "entrance fees" renders correctly, "parking tag fees" never appears |
| DE/FR contain no leftover English generator text | ✅ the only English substrings in any DE/FR string are airport **proper names** ("Cedar City Regional Airport" etc. — official names are not translated, same as the original 10 pilot parks); every generator word (Routenkarte, Mietwagen, Campingplätze, Eintrittsgebühren, carte d'itinéraire, location de voiture, frais d'entrée, …) is correctly translated |
| Title ≤ 60 chars, description 70–160 chars | ✅ checked programmatically over all 42 pairs — **zero out of bounds** (shortest description 104 chars, longest 160; longest title 59) |

**No problems found; no generator bugs required by this check alone.** (Two separate bugs — below — were
found by steps 3 and 4's own checks, not this one.)

Full title/description table (42 rows) is in `dump.json`'s `wave2Candidates[].byLocale`.

## 3. Campground display names

Scanned every campground name across all 24 park-facts files for a recreation.gov-style suffix. Found 15
names (across 5 of the 24 files) carrying one of three shapes, all within the 14 wave-2 parks:

| Shape | Example | Parks |
|---|---|---|
| `(City, ST)` | `Chisos Basin Campground (Big Bend, TX)` | big-bend (×3) |
| `(ST)` | `Cottonwood Campground (CA)` | joshua-tree (×1), kings-canyon + sequoia (×4 each, same shared campground list) |
| `- Park (ST)` | `Big Meadows Campground - Shenandoah (VA)` | shenandoah (×1) |
| `-<unit name>` | `Dorst Creek Campground-Sequoia and Kings Canyon National Park` | kings-canyon + sequoia (shared row) |

Added `displayCampgroundName()` (`src/lib/data/parkFacts.ts`) — a pure, DISPLAY-ONLY formatter; the stored
`name.value` is never touched. It strips a trailing `(City, ST)`/`(ST)` location tag, then a trailing
`-<unit name>`-style clause ending in "National Park(s)", then — only when a location tag was actually
found and removed — a leftover bare `- <Place>` fragment (covers Shenandoah's case, where the paren and
the dash-place are two separate pieces). Verified against **every** campground name with a `(` or `-` in
all 24 files (15 names) — all 15 clean up correctly, and the other ~140 unaffected campground names pass
through unchanged (confirmed no false positives). Wired into the one place campground names render:
`CampgroundFactsTable` (`src/components/guides/ParkFacts.tsx`).

**Kings Canyon + Sequoia** share one data row (`seki`) and the same 11-campground list. Both slugs now
render the same list with "Dorst Creek Campground" (not "...-Sequoia and Kings Canyon National Park") —
no duplicated/wrong park name on either page. Confirmed in the step-6 render check below.

## 4. Seasonal fee rendering (budget card bug)

**Found a real pre-existing bug the task's step 4 asked about:** the "Your trip budget" card's "Park
entrance" row (`TripCosts` in `DestinationPageView.tsx`) read `fees?.entries[0]` directly. For Crater
Lake, `entries[0]` is `"Private Vehicle (May 22-Oct 31)" $30.00` — a summer-only price; the winter price
`"Private Vehicle (Nov 1-May 21)" $20.00` existed in the data but was never shown anywhere on the budget
card, only buried in the full `feesOneLine()` breakdown elsewhere on the page.

Fixed with `entranceFeeDisplay()` (`src/lib/data/parkFacts.ts`), a pure function `TripCosts` now calls
instead of reading `entries[0]`:
- Picks the park's **"Private Vehicle"**-labeled entry as the base (not blindly `entries[0]`) — this also
  fixed a second, independent ordering bug: Haleakala's `fees.entries[0]` is `"Motorcycle" $25.00` (NPS
  extraction order), so the budget card was showing the motorcycle fee as "Park entrance" ahead of the car
  fee every other park shows. Falls back to `entries[0]` only when no "Private Vehicle" entry exists
  (Great Smoky Mountains' parking tag).
- When nps.gov lists that same category at two season prices (grouped by stripping the `(season)` suffix
  from the label), shows a **price range** (`$20.00–$30.00`) as the value, plus a **note breaking out both
  seasons' own label and price verbatim** (`Private Vehicle (May 22-Oct 31): $30.00 · Private Vehicle (Nov
  1-May 21): $20.00`) — never a single number standing in for a seasonal price.

Checked: Crater Lake is the only one of the 14 wave-2 parks (and the only one of all 24 park-facts files)
with more than one entry sharing a base label — confirmed by scanning every file's fee entries. All 13
other wave-2 parks render unchanged (`"Private Vehicle $X.XX"` + the stored detail sentence as the note);
Haleakala now correctly shows `"Private Vehicle $30.00"` instead of `"Motorcycle $25.00"`.

## 5. Enabled parks

All 14 candidates passed steps 2–4 cleanly (no park was excluded). Added to `PLACE_TRUST_PILOT`
(`src/lib/data/placePilot.ts`) in the task's priority order, directly after the existing 10:

olympic, joshua-tree, bryce-canyon, mount-rainier, shenandoah, haleakala-national-park,
death-valley-national-park, canyonlands-national-park, capitol-reef-national-park,
sequoia-national-park, kings-canyon-national-park, badlands-national-park, big-bend-national-park,
crater-lake-national-park.

`PLACE_TRUST_PILOT` now has **24 slugs** (10 + 14). `PLACE_TRUST_PILOT_WAVE2`/`WAVE3` placeholders are kept
as empty, documented placeholders (wave 2's candidates are listed directly in the main array instead of
being moved out of the placeholder, since all 14 passed cleanly) — `PLACE_TRUST_PILOT_WAVE3` stays the
next rollout's placeholder. No park was left out.

Updated `src/test/placeTrustPilot.test.ts`'s `PLACE_TRUST_PILOT` equality assertion to the new 24-slug
list (the only existing test this change touched).

## 6. Render check

Rendered 4 parks — Crater Lake (seasonal fee), Big Bend (3× `(City, ST)` campground suffixes), Shenandoah
(paren + bare dash-place suffix), and the required Kings Canyon (shared-row dedup) — in en/de/fr, using
only the real production functions now that they're enabled (`pilotSearchText`, `pilotGeneratedFaqs`,
`entranceFeeDisplay`, `CampgroundFactsTable`). Script: `scripts/audits/pilot-wave-2/render.test.ts` (run
with `RUN_PILOT_WAVE2_RENDER=1 npx vitest run scripts/audits/pilot-wave-2/render.test.ts`; full output in
`render-dump.json`).

### Crater Lake

| | en | de | fr |
|---|---|---|---|
| Title | Crater Lake Trip Planner: MFR Airport, Car, Map | Crater Lake Reiseplaner: Flughafen MFR, Auto, Karte | Crater Lake: Aéroport MFR, Voiture, Carte |
| Description | Nearest airport: Rogue Valley International-Medford Airport (MFR) for Crater Lake: route map, car rental, park campgrounds and entrance fees. | Nächster Flughafen: Rogue Valley International-Medford Airport (MFR) für Crater Lake: Routenkarte, Mietwagen, Campingplätze im Park und Eintrittsgebühren. | Aéroport le plus proche MFR pour Crater Lake : carte d'itinéraire, location de voiture, campings du parc et frais d'entrée. |
| Fee line | Park entrance: $20.00–$30.00 | Parkeintritt: $20.00–$30.00 | Entrée du parc: $20.00–$30.00 |
| Campground heading | Campground | Campingplatz | Camping |
| Campground names | Mazama Village Campground | Mazama Village Campground | Mazama Village Campground |
| FAQ "cost to enter" | Entrance fees: Private Vehicle (May 22-Oct 31) $30.00 · Private Vehicle (Nov 1-May 21) $20.00 · Motorcycle (May 22-Oct 31) $25.00 · Motorcycle (Nov 1-May 21) $15.00 · Per Person $15.00. Annual park pass: $55.00. | Eintrittsgebühren: … (same figures) … Jahreskarte: $55.00. | Frais d'entrée : … (mêmes chiffres) … Pass annuel du parc : $55.00. |

The budget-card fee line correctly shows the range, not a bare "$30.00"; the FAQ (a different, unaffected
code path using `feesOneLine()`) still correctly shows both seasons broken out.

### Big Bend

Fee line: `Park entrance: Private Vehicle $30.00` (en) / `Parkeintritt: …` (de) / `Entrée du parc: …` (fr).
Campground heading: Campground / Campingplatz / Camping. **Campground names (all 3 locales):** `Chisos
Basin Campground`, `Cottonwood`, `Rio Grande Village` — the `(Big Bend, TX)` suffix is gone from every one,
the stored sourced name is untouched in the data file.

### Shenandoah

Fee line: `Park entrance: Private Vehicle $30.00` / `Parkeintritt: …` / `Entrée du parc: …`. Campground
heading: Campground / Campingplatz / Camping. **Campground names:** `Big Meadows Campground`, `Loft
Mountain Campground`, `Mathews Arm Campground`, `Lewis Mountain Campground` — the `- Shenandoah (VA)`
suffix is gone.

### Kings Canyon (required)

Title/description/fee line render correctly (`Car & RV` — Kings Canyon has sourced RV data). **Campground
names (11, shared with Sequoia):** `Dorst Creek Campground`, `Sunset Campground`, `Moraine Campground`,
`Atwell Mill Campground`, `Azalea Campground`, `Buckeye Flat Campground`, `Cold Springs Campground`,
`Crystal Springs Campground`, `Potwisha Campground`, `Sentinel Campground`, `Sheep Creek Campground` — no
`(CA)` suffixes, no `-Sequoia and Kings Canyon National Park` duplicated-park-name suffix, and Sequoia's
own page renders the identical cleaned list (confirmed in `render-dump.json`) — neither page shows a wrong
or duplicated park name.

### Other checks

- `npx vitest run src/test/seoInvariants.test.ts src/test/linkGraph.test.ts` — **both pass** (6/6 tests).
  seoInvariants builds head/JSON-LD/sitemap entries for every page family from repo data and asserts zero
  violations; linkGraph asserts every emitted URL resolves to 200. Enabling 14 existing slugs in
  `PLACE_TRUST_PILOT` changes page *content*, not the URL set, so the sitemap's URL count is unchanged —
  confirmed by both tests passing unchanged.
- `npx tsc --noEmit` — clean.
- `npx vitest run` (default TZ), `TZ=UTC`, `TZ=Europe/Istanbul` — all three identical: **134 test files
  passed, 8 skipped (142 — the two new self-skipping audit scripts added this task); 1063 tests passed, 8
  skipped (1071)**. The only existing test this task changed is `placeTrustPilot.test.ts`'s
  `PLACE_TRUST_PILOT` equality assertion (updated to the new 24-slug list); no other test needed a change.

## Bundle delta

Client JS (`.output/public/assets/*.js`), gzip, `main` vs this branch:

| | main | pilot-wave-2 | delta |
|---|---|---|---|
| All client JS, gzip | 1,026,160 bytes | 1,026,609 bytes | **+449 bytes** |
| `DestinationPageView-*.js` chunk, gzip | 21,528 bytes | 21,521 bytes | −7 bytes (chunk-split noise) |

The +449-byte delta is the two new pure functions in `parkFacts.ts` (`displayCampgroundName`,
`entranceFeeDisplay`) plus 14 new string literals in `placePilot.ts`'s `PLACE_TRUST_PILOT` array — no new
components, no new dependencies, no per-visit cost added.

## Summary

- Step 0: main healthy after allowing the private npm registry host; no dependency revert needed.
- Step 1: 24/61 pass, exactly as expected — no difference.
- Step 2: 42 title/description pairs (14 parks × 3 locales) all clean — no generator bug found by this
  check specifically.
- Step 3: fixed campground-name display stripping (15 names across 5 files); Kings Canyon/Sequoia dedup
  confirmed clean.
- Step 4: fixed the budget card's `entries[0]` bug — found and fixed two real issues (Crater Lake's hidden
  season, Haleakala's motorcycle-before-car ordering).
- Step 5: all 14 candidates enabled; none excluded.
- Step 6: render check clean for 4 parks × 3 locales; seoInvariants/linkGraph/sitemap unchanged; full
  vitest green in all 3 timezones; bundle delta +449 bytes gzip.
