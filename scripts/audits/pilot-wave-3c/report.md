# pilot-wave-3c

Branch: `pilot-wave-3c` (from `origin/main` @ `3c82fe12`, after PR #49/park-facts-wave3c merged).
Scope: re-verify main, re-run the gate over all 61 slugs, enable all 3 new wave-3c parks (Denali,
Everglades, Mesa Verde) in `PLACE_TRUST_PILOT`, audit title/description + a specific Denali
drive-through-wording check, render samples, full verification. No other park, no new URLs.

## 0. Pull main + typecheck + full vitest

- `git fetch origin main && git checkout -b pilot-wave-3c origin/main` → tip `3c82fe12` ("Merge pull
  request #49 from suleymankaya81-coder/park-facts-wave3c"). PR #49 confirmed merged.
- `npx tsc --noEmit` on main: clean.
- `npx vitest run` on main, before any change: **134 test files passed, 13 skipped (147); 1096 tests
  passed, 13 skipped (1109)**.

Main is healthy; proceeding was correct.

## 1. Gate re-run over all 61 slugs

Re-used `scripts/audits/park-facts-wave3c/gate.test.ts` (still valid: `PLACE_TRUST_PILOT` on fresh main
has exactly the 35 waves-1/2/3 parks, disjoint from its `NEW_CANDIDATES` list of the same 3 slugs this
task enables) — `RUN_PARK_FACTS_WAVE3C_GATE=1 npx vitest run scripts/audits/park-facts-wave3c/gate.test.ts`.

**Result: 38 pass — exactly the expected 35 (waves 1-3) + 3 (Denali, Everglades, Mesa Verde). No
difference from the task's expectation.** The gate is unaffected by the enable decision itself (it checks
data completeness), and this task doesn't change any of the four gate-checked data files, so re-running
the already-existing gate script against current main confirms the same result park-facts-wave3c reported
after adding the three park-facts files.

## 2. Enabled parks

All 3 added to `PLACE_TRUST_PILOT` (`src/lib/data/placePilot.ts`) as a new "wave 3c" block, directly after
wave 3's `wind-cave-national-park`, in alphabetical order:

denali-national-park, everglades-national-park, mesa-verde-national-park.

`PLACE_TRUST_PILOT` now has **38 slugs** (35 + 3). No other park, no new URL (all 3 already had published
destination pages before this change; enabling only changes page content for them). Updated the one
existing test asserting the exact `PLACE_TRUST_PILOT` list (`src/test/placeTrustPilot.test.ts`) to the
38-slug list, with explicit `isTrustPilot(...) === true` assertions for all 3 and a comment naming why
they were the last wave-3 candidates to land (NPS-camping-page campgrounds, not Recreation.gov). Two
other assertions in the same file used `denali-national-park` as a "not a pilot park" negative example
(now untrue) and were updated to `carlsbad-caverns-national-park` (confirmed present in
`destination-geo.json`, confirmed not in `PLACE_TRUST_PILOT`).

## 3. Title/description audit (3 enabled parks, EN/DE/FR) — using the real, now-live `pilotSearchText`

`scripts/audits/pilot-wave-3c/audit.test.ts` (`RUN_PILOT_WAVE3C=1 npx vitest run
scripts/audits/pilot-wave-3c/audit.test.ts`) calls `pilotSearchText()` directly for the 3 enabled parks ×
3 locales = 9 pairs — the real production function, now actually enabled.

| Check | Result |
|---|---|
| Title ≤ 60, description 70–160 chars | ✅ all 9 pairs within bounds (checked programmatically) |
| Airport IATA matches `airport-park.json` | ✅ FAI (Denali), MIA (Everglades), CEZ (Mesa Verde) — same source as the gate |
| No "RV"/"Car & RV" claim | ✅ `hasRvRental: false` for all 3 (no sourced `rv_limit` anywhere in their campgrounds); every title/description says "Car" only |
| Entrance-fee clause matches sourced fees | ✅ all 3 have real priced `entries` (not a no-entrance-pass sentence), so all three correctly say "entrance fees" |
| No leftover English in DE/FR beyond airport proper names | ✅ same precedent as every earlier wave |

**No clause not backed by data was found.** Full 9-pair table is in `dump.json`'s `titles`.

### 3(a) Denali: checked for any clause implying private-vehicle access beyond mile 15

Denali's own `access-rules.json` row carries a `transport`-scope rule (not used by any entry-rule FAQ,
since that FAQ only reads `scope: "park_entry"` rules — Denali's own entry rule is `none_listed` with no
quote): *"In the summer, the first 15 miles are open for public (non-commercial) vehicles to drive and
buses provide transportation along the rest of the road."* Three of Denali's six listed campgrounds
(Teklanika River, Igloo Creek, Wonder Lake) sit well beyond mile 15 and are not reachable by a visitor's
own rental car — only by the park's own shuttle/bus system.

Printed and read every word of every generated sentence for Denali in all 3 locales (title, description,
all 3 FAQ questions and answers) and ran a pattern scan (`drive through/across/into the park`, `drive the
full/entire/whole`, `explore the park by car`, `drive to every/all`, `self-drive the park`) against all of
them. **Zero matches, and manual review confirms why**: every mention of a car is generic and accurate —
"car rental" (the page's own offering, true: a rental car is how visitors reach the entrance area and the
first-15-mile stretch), "Fairbanks International (FAI) is about 2–3 h away by car" (the drive from the
*airport* to the park, not a claim about the Park Road itself), and the fee answer states only "Per
Person $15.00" — correctly never inventing a "Private Vehicle" fee category Denali's own fees page doesn't
list (consistent with limited private-vehicle access, not contradicting it). **No generated sentence
implies you can drive your own car through the park, or to every listed campground.** Nothing needed
fixing; this is reported as a clean, checked result, not an invented one.

Full text for all 3 locales is in `dump.json`'s `driveThroughHits` (empty array) and `titles.denali-national-park`.

### 3(b) Mesa Verde: seasonal fees render with seasons in all three places

| Surface | Value |
|---|---|
| Fee line | `Private Vehicle (May 1-Oct 31) $30.00 · Motorcycle (May 1-Oct 31) $25.00 · Private Vehicle (Nov 1-Apr 30) $20.00 · Motorcycle (Nov 1-Apr 30) $15.00 · Per Person (May 1-Oct 31) $15.00 · Per Person (Nov 1-Apr 30) $15.00 (annual pass $55.00)` |
| Budget row | value `$20.00–$30.00` / note: `Private Vehicle (May 1-Oct 31): $30.00 · Private Vehicle (Nov 1-Apr 30): $20.00` |
| FAQ "cost to enter" | `Entrance fees: Private Vehicle (May 1-Oct 31) $30.00 · Motorcycle (May 1-Oct 31) $25.00 · Private Vehicle (Nov 1-Apr 30) $20.00 · Motorcycle (Nov 1-Apr 30) $15.00 · Per Person (May 1-Oct 31) $15.00 · Per Person (Nov 1-Apr 30) $15.00. Annual park pass: $55.00.` |

All three carry the `(May 1-Oct 31)` / `(Nov 1-Apr 30)` season qualifiers verbatim; the budget row groups
the two "Private Vehicle" entries into a `$20.00–$30.00` range (same mechanism Crater Lake and Lassen
Volcanic already use), with both season prices broken out by label in the note rather than silently
picking one season's price.

### 3(c) Everglades: campground heading says "listed by the National Park Service"

Rendered `OfficialInformation`'s campgrounds `<h3>` directly: **"Campgrounds listed by the National Park
Service"** (EN) / "Campgrounds listed by the National Park Service" in DE, FR per their own translations
(checked both, see `dump.json`'s `everglades`) — never "Recreation.gov" (`containsRecreationGovClaim:
false`). Everglades' two campgrounds (Flamingo, Long Pine Key) are both `www.nps.gov`-sourced, so
`campgroundSourceKind()` correctly returns `"nps"`.

## 4. Render samples: Denali and Mesa Verde (en/de/fr)

Built from the real, now-enabled production functions; full output in `scripts/audits/pilot-wave-3c/dump.json`'s
`samples`.

### Denali (person-only fee, no RV claim)

| | en | de | fr |
|---|---|---|---|
| Title | Denali Trip Planner: FAI Airport, Car, Map | Denali Reiseplaner: Flughafen FAI, Auto, Karte | Planificateur de voyage Denali: Aéroport FAI, Voiture, Carte |
| Description | Nearest airport: Fairbanks International (FAI) for Denali: route map, car rental, park campgrounds and entrance fees. | Nächster Flughafen: Fairbanks International (FAI) für Denali: Routenkarte, Mietwagen, Campingplätze im Park und Eintrittsgebühren. | Aéroport le plus proche : Fairbanks International (FAI) pour Denali : carte d'itinéraire, location de voiture, campings du parc et frais d'entrée. |
| Fee line | Per Person $15.00 (annual pass $45.00) | *(same — sourced text, never translated)* | *(same)* |
| Budget row | `Per Person $15.00` / note: *"Denali charges an entrance fee year-round. Youth age 15 or younger are free. For people age 16 or older, the $15 entrance fee provides a 7-day entrance permit. Be prepared to show your receipt or pass (digital or physical) if requested by park staff."* | *(same figures/text, sourced)* | *(same)* |
| Campground heading | Campgrounds listed by the National Park Service | *(DE translation)* | *(FR translation)* |
| Campground names | Riley Creek, Savage River, Sanctuary River, Teklanika River, Igloo Creek, Wonder Lake Campground | *(same)* | *(same)* |
| FAQ questions | Do I need a reservation to enter Denali? / Which airport should I fly into for Denali? / What does it cost to enter Denali? | Brauche ich eine Reservierung für den Eintritt in Denali? / In welchen Flughafen sollte ich für Denali fliegen? / Was kostet der Eintritt in Denali? | Ai-je besoin d'une réservation pour entrer dans Denali ? / Dans quel aéroport dois-je atterrir pour Denali ? / Combien coûte l'entrée à Denali ? |

### Mesa Verde (seasonal fee)

| | en | de | fr |
|---|---|---|---|
| Title | Mesa Verde Trip Planner: CEZ Airport, Car, Map | Mesa Verde Reiseplaner: Flughafen CEZ, Auto, Karte | Mesa Verde: Aéroport CEZ, Voiture, Carte |
| Description | Nearest airport: Cortez Municipal Airport (CEZ) for Mesa Verde: route map, car rental, park campgrounds and entrance fees. | Nächster Flughafen: Cortez Municipal Airport (CEZ) für Mesa Verde: Routenkarte, Mietwagen, Campingplätze im Park und Eintrittsgebühren. | Aéroport le plus proche : Cortez Municipal Airport (CEZ) pour Mesa Verde : carte d'itinéraire, location de voiture, campings du parc et frais d'entrée. |
| Fee line / Budget row / FAQ answer | see §3(b) above | *(same figures, sourced text)* | *(same)* |
| Campground heading | Campgrounds listed by the National Park Service | *(DE translation)* | *(FR translation)* |
| Campground names | Morefield Campground | *(same)* | *(same)* |
| FAQ questions | Do I need a reservation to enter Mesa Verde? / Which airport should I fly into for Mesa Verde? / What does it cost to enter Mesa Verde? | Brauche ich eine Reservierung für den Eintritt in Mesa Verde? / In welchen Flughafen sollte ich für Mesa Verde fliegen? / Was kostet der Eintritt in Mesa Verde? | Ai-je besoin d'une réservation pour entrer dans Mesa Verde ? / Dans quel aéroport dois-je atterrir pour Mesa Verde ? / Combien coûte l'entrée à Mesa Verde ? |

## 5. Verification

- `npx vitest run src/test/seoInvariants.test.ts src/test/linkGraph.test.ts` — **both pass** (6/6). All 3
  parks already had published destination pages before this change; enabling the trust pilot for them
  only changes page content, never the URL set — sitemap URL count is unaffected, confirmed by both tests
  passing unchanged.
- `npx tsc --noEmit` — clean.
- `npx vitest run` (default TZ), `TZ=UTC`, `TZ=Europe/Istanbul` — all three identical: **134 test files
  passed, 14 skipped (148 — the new self-skipping audit script added this task); 1099 tests passed, 14
  skipped (1113)**. The only existing test this task changed is `placeTrustPilot.test.ts` (the
  `PLACE_TRUST_PILOT` equality assertion updated to the new 38-slug list, plus two unrelated negative
  examples that happened to use `denali-national-park` before it was true).

## Bundle delta

Client JS (`.output/public/assets/*.js`), gzip, `main` (`3c82fe12`) vs this branch, isolating the one
bundle-affecting file (`placePilot.ts`) to its `origin/main` version and rebuilding:

| | main | pilot-wave-3c (3 enabled) | delta |
|---|---|---|---|
| All client JS, gzip | 1,027,283 bytes | 1,027,360 bytes | **+77 bytes** |

The delta is exactly the 3 new string literals added to `PLACE_TRUST_PILOT` plus the new comment block
(stripped at build time, so the literals alone account for it) — no new components, no new dependencies,
no per-visit cost added.

## Summary

- Step 0: main healthy, PR #49 confirmed merged.
- Step 1: 38/61 pass, exactly as expected — no difference.
- Step 2: **all 3 wave-3c candidates enabled**; `PLACE_TRUST_PILOT` now 38 slugs; no new URLs; one
  existing test updated (exact-list assertion + two now-stale negative examples).
- Step 3: 9 title/description pairs (3 parks × en/de/fr) all clean, no clause not backed by data.
  Denali's specific drive-through-wording check came back clean (reported, not invented) — a pattern scan
  plus full manual read of every generated sentence found nothing implying private-vehicle access beyond
  the Park Road's actual mile-15 limit. Mesa Verde's seasonal fee renders with seasons in the fee line,
  budget row and FAQ. Everglades' campground heading correctly says "listed by the National Park Service".
- Step 4: render samples for Denali and Mesa Verde all read sensibly in en/de/fr.
- Step 5: seoInvariants/linkGraph/sitemap unchanged; full vitest green in all 3 timezones; bundle delta
  +77 bytes gzip.
