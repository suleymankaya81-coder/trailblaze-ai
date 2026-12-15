# pilot-wave-3

Branch: `pilot-wave-3` (from `origin/main` @ `f3da9afe`, after PR #47/park-facts-wave3 merged).
Scope: re-verify main, re-run the gate over all 61 slugs, enable 8 of the 11 wave-3 parks in
`PLACE_TRUST_PILOT`, audit title/description + render samples, check the cave-tour/bathhouse disclosure
gap. No new URLs.

**Update**: of the 11 wave-3 candidates, 3 (hot-springs-national-park, mammoth-cave-national-park,
wind-cave-national-park) are held back from `PLACE_TRUST_PILOT` in this PR -- see §3's disclosure gap and
§2. They keep their park-facts data and still pass the gate; only the enable decision changed.

## 0. Pull main + typecheck + full vitest

- `git fetch origin main && git checkout -b pilot-wave-3 origin/main` → tip `f3da9afe` ("Merge pull
  request #47 from suleymankaya81-coder/park-facts-wave3"). PR #47 confirmed merged.
- `npx tsc --noEmit` on main: clean.
- `npx vitest run` on main, before any change: **134 test files passed, 9 skipped (143); 1070 tests
  passed, 9 skipped (1079)**.

Main is healthy; proceeding was correct.

## 1. Gate re-run over all 61 slugs

`scripts/audits/pilot-wave-3/gate.test.ts` (read-only; `RUN_PILOT_WAVE3_GATE=1 npx vitest run
scripts/audits/pilot-wave-3/gate.test.ts`) re-runs `pilotGateStatusFromFiles` over every slug before any
change.

**Result: 35 pass — exactly the expected 24 (waves 1-2) + 11 (wave 3, including the 3 held back below).
No difference from the task's expectation.** The gate itself is about data completeness, not the enable
decision, so it is unaffected by which of the 11 end up in `PLACE_TRUST_PILOT`. Full dump in
`gate-dump.json`.

## 2. Enabled parks

Of the 11 gate-passing candidates, **8 are enabled** in `PLACE_TRUST_PILOT`
(`src/lib/data/placePilot.ts`), in the task's given order, directly after the existing 24:

black-canyon-of-the-gunnison, congaree-national-park, great-sand-dunes-national-park,
guadalupe-mountains-national-park, indiana-dunes-national-park, lassen-volcanic-national-park,
pinnacles-national-park, theodore-roosevelt-national-park.

**3 are held back**, named in a code comment next to the list in `placePilot.ts`:

> Held back (pilot-wave-3): hot-springs-national-park, mammoth-cave-national-park and
> wind-cave-national-park pass the gate and keep their park-facts data, but are intentionally NOT enabled
> yet -- their fees.no_entrance_pass fact makes the page say "Free"/"no entrance fee" with nothing on the
> page stating that Mammoth Cave's and Wind Cave's ranger-led cave tours, and Hot Springs' historic
> bathhouse/spa services, are paid separately. That would read as "the whole visit is free," which the
> site has no sourced fact to actually support. Enable them once a real sourced tour/bathhouse fee fact
> exists (same path as every other fact: extracted, never hand-written) or the owner decides how to phrase
> the caveat without overstating what "free entrance" means.

`PLACE_TRUST_PILOT` now has **32 slugs** (24 + 8). No other park, no new URL (all 11 wave-3 slugs,
enabled or held back, already have published destination pages; enabling only changes page content for
the 8). Updated the one existing test asserting the exact `PLACE_TRUST_PILOT` list
(`src/test/placeTrustPilot.test.ts`) to the 32-slug list, with explicit `isTrustPilot(...) === false`
assertions for all 3 held-back slugs; no other test needed a change.

## 3. Title/description audit (8 enabled parks, EN/DE/FR) — using the real, now-live `pilotSearchText`

`scripts/audits/pilot-wave-3/audit.test.ts` (`RUN_PILOT_WAVE3=1 npx vitest run
scripts/audits/pilot-wave-3/audit.test.ts`) calls `pilotSearchText()` directly for the 8 enabled parks ×
3 locales = 24 pairs — the real production function, not a mirror, since these parks are now actually
enabled. (The 3 held-back parks are deliberately excluded from this audit: `pilotSearchText()` itself
refuses any slug not in `PLACE_TRUST_PILOT`, so there is nothing live to check for them.)

| Check | Result |
|---|---|
| Title ≤ 60, description 70–160 chars | ✅ all 24 pairs within bounds (checked programmatically) |
| Airport IATA matches `airport-park.json` | ✅ comes from `buildPilotFacts()`, same source as the gate |
| "Car"/"RV" only if sourced RV data backs it | ✅ only `great-sand-dunes-national-park` has `hasRvRental: true` among the 8; the other 7 show "Car" only |
| `no_entrance_pass` → "no entrance fee" clause, never "entrance fees" | ✅ congaree correctly shows "no entrance fee" / "keine Eintrittsgebühr" / "pas de frais d'entrée" (the only enabled no_entrance_pass park); the other 7 (paid) correctly show "entrance fees" |
| "in-park lodges" only with sourced lodging | ✅ none of the 8 have sourced lodging — never appears |
| No leftover English in DE/FR beyond airport proper names | ✅ same precedent as waves 1-2 |

**No clause not backed by data was found.** Full 24-pair table is in `dump.json`'s `titles`.

### Cave tours / bathhouse disclosure (Mammoth Cave, Wind Cave, Hot Springs) — why these 3 are held back

Checked every field in these 3 parks' park-facts files (`fees`, `reservations`, `access`, `entry`, `lodging`)
for any sourced statement that cave tours (Mammoth Cave, Wind Cave) or bathhouse/spa services (Hot
Springs) cost money separately from the free entrance. **`reservations`, `access` and `entry` are all
empty `[]`/`undefined` for all three** — no such fact was ever extracted. Confirmed the actual (would-be)
rendered output carries nothing about it either:

- Fee line / budget row (all three): just `"Free"` + the verbatim sentence, e.g. *"An entrance pass is not
  required to access Mammoth Cave National Park."* — no mention of tours.
- Generated FAQs (all three): only "Do I need a reservation to enter X?", "Which airport…", and "What does
  it cost to enter X?" (answered "No entrance fee…") — no FAQ about tour/bathhouse pricing exists, because
  `pilotGeneratedFaqs()` only ever builds from the entry-rule, airport and fee facts that exist.

**Per the original task's instruction, no text was invented.** This was reported, not fixed, as a real
content gap: a visitor reading these three pages would see "Free" / "No entrance fee" and could
reasonably assume the whole visit is free, when in fact Mammoth Cave's ranger-led cave tours, Wind Cave's
ranger-led cave tours, and Hot Springs' historic bathhouse/spa services are well-known to be separately
paid experiences — this site simply has no sourced fact to say so yet. **This update acts on that
finding**: rather than ship the misleading impression to visitors, these 3 parks are held back from
`PLACE_TRUST_PILOT` until either a real sourced tour/bathhouse fee fact exists (extracted the same way as
every other fact) or the owner decides how to phrase the caveat without overstating what "free entrance"
means. Their park-facts data stays in the repo and they still pass the gate -- only the enable decision
changed.

## 4. Render samples: Lassen, Guadalupe, Congaree, Black Canyon (en/de/fr)

Built from the real, now-enabled production functions; full output in `dump.json`'s `samples`. (Mammoth
Cave, originally sampled here, is replaced with Congaree — still a `no_entrance_pass` example, now from
the enabled set.)

### Lassen Volcanic (seasonal fee)

| | en | de | fr |
|---|---|---|---|
| Title | Lassen Volcanic Trip Planner: RDD Airport, Car, Map | Lassen Volcanic Reiseplaner: Flughafen RDD, Auto, Karte | Lassen Volcanic: Aéroport RDD, Voiture, Carte |
| Description | Nearest airport: Redding Municipal Airport (RDD) for Lassen Volcanic: route map, car rental, park campgrounds and entrance fees. | Nächster Flughafen: Redding Municipal Airport (RDD) für Lassen Volcanic: Routenkarte, Mietwagen, Campingplätze im Park und Eintrittsgebühren. | Aéroport le plus proche : Redding Municipal Airport (RDD) pour Lassen Volcanic : carte d'itinéraire, location de voiture, campings du parc et frais d'entrée. |
| Fee line | Private Vehicle (Apr 16-Nov 30) $30.00 · … · Per Person (Dec 1-Apr 15) $10.00 (annual pass $55.00) | *(same, not translated — sourced text)* | *(same)* |
| Budget row | `$10.00–$30.00` / note: "Private Vehicle (Apr 16-Nov 30): $30.00 · Private Vehicle (Dec 1-Apr 15): $10.00" | *(same figures)* | *(same figures)* |
| Campground heading | Campground | Campingplatz | Camping |
| Campground names | Manzanita Lake, Butte Lake, Summit Lake South, Summit Lake North, Southwest Campground, Warner Valley Campground | *(same)* | *(same)* |
| FAQ questions | Do I need a reservation to enter Lassen Volcanic? / Which airport should I fly into for Lassen Volcanic? / What does it cost to enter Lassen Volcanic? | Brauche ich eine Reservierung für den Eintritt in Lassen Volcanic? / In welchen Flughafen sollte ich für Lassen Volcanic fliegen? / Was kostet der Eintritt in Lassen Volcanic? | Ai-je besoin d'une réservation pour entrer dans Lassen Volcanic ? / Dans quel aéroport dois-je atterrir pour Lassen Volcanic ? / Combien coûte l'entrée à Lassen Volcanic ? |

### Guadalupe Mountains (per-person fee, no vehicle entry)

Title/description: `Guadalupe Mountains Trip Planner: ELP Airport, Car, Map` (en) /
`Guadalupe Mountains Reiseplaner: Flughafen ELP, Auto, Karte` (de) /
`Guadalupe Mountains: Aéroport ELP, Voiture, Carte` (fr). Budget row: `Per Person $10.00` / note: *"An
entrance fee of $10 per person (16 years of age and older) is required; …"* — renders sensibly (falls
back from "Private Vehicle" to the first real entry, same as Great Smoky Mountains' parking tag in
pilot-wave-2). Campground heading/names: Campground/Campingplatz/Camping; Dog Canyon Campground, Pine
Springs Campground. FAQ: same 3-question shape as Lassen.

### Congaree (no_entrance_pass)

Title: `Congaree Trip Planner: CAE Airport, Car, Map` (en) / `Congaree Reiseplaner: Flughafen CAE, Auto,
Karte` (de) / `Congaree: Aéroport CAE, Voiture, Carte` (fr). Description ends "…and no entrance fee." (en)
/ "…und keine Eintrittsgebühr." (de) / "…et pas de frais d'entrée." (fr). Budget row:
`Free`/`Kostenlos`/`Gratuit` + the verbatim sentence as the note. Campground heading/names:
Campground/Campingplatz/Camping; Bluff Hike In Camping, Longleaf Campground. FAQ "cost to enter" (en):
*"No entrance fee. NPS states: "An entrance pass is not required to access Congaree National Park.""* —
unlike Mammoth Cave/Wind Cave/Hot Springs, Congaree has no paid-tour or paid-facility concern, so "Free"
is complete and accurate here.

### Black Canyon of the Gunnison

Title/description: `Black Canyon of the Gunnison: MTJ Airport, Car, Map` (en) /
`Black Canyon of the Gunnison: Flughafen MTJ, Auto, Karte` (de) /
`Black Canyon of the Gunnison: Aéroport MTJ, Voiture, Carte` (fr). Budget row: `Private Vehicle $30.00` /
note: *"7-Day Vehicle Pass. Entrance fees cover all persons in a single, private, non-commercial
vehicle."* Campground names: **"Black Canyon Of The Gunnison North Rim Campground"**, **"…South Rim
Campground"** — recreation.gov's own Title Case ("Of The"), not a stripped suffix; `displayCampgroundName`
has nothing to strip here (no parenthetical/hyphen suffix), so this renders as published. Flagged, not
fixed, in park-facts-wave3's report; still the case here, unchanged.

## 5. Verification

- `npx vitest run src/test/seoInvariants.test.ts src/test/linkGraph.test.ts` — **both pass** (6/6). All 11
  wave-3 slugs already had published destination pages before this change; enabling the trust pilot for 8
  of them only changes page content, never the URL set — sitemap URL count is unaffected, confirmed by
  both tests passing unchanged.
- `npx tsc --noEmit` — clean.
- `npx vitest run` (default TZ), `TZ=UTC`, `TZ=Europe/Istanbul` — all three identical: **134 test files
  passed, 11 skipped (145 — the two self-skipping audit scripts added this task); 1078 tests passed, 11
  skipped (1089)**. The only existing test this task changed is `placeTrustPilot.test.ts`'s
  `PLACE_TRUST_PILOT` equality assertion (updated to the new 32-slug list, with explicit
  `isTrustPilot(...) === false` checks for the 3 held-back slugs).

## Bundle delta

Client JS (`.output/public/assets/*.js`), gzip, `main` vs this branch:

| | main | pilot-wave-3 (8 enabled) | delta |
|---|---|---|---|
| All client JS, gzip | 1,026,809 bytes | 1,026,858 bytes | **+49 bytes** |

The delta is exactly the 8 new string literals added to `PLACE_TRUST_PILOT` — no new components, no new
dependencies, no per-visit cost added. (The held-back comment itself is a code comment, stripped at build
time, and does not affect bundle size.)

## Summary

- Step 0: main healthy, PR #47 confirmed merged.
- Step 1: 35/61 pass, exactly as expected — no difference (unaffected by the enable decision).
- Step 2: **8 of 11 candidates enabled**; 3 held back with a code comment naming them and why;
  `PLACE_TRUST_PILOT` now 32 slugs; no new URLs.
- Step 3: 24 title/description pairs (8 parks × en/de/fr) all clean, no clause not backed by data. The
  cave-tour/bathhouse disclosure gap that motivated holding back Mammoth Cave, Wind Cave and Hot Springs
  is documented in detail; still not invented text for.
- Step 4: render samples for Lassen, Guadalupe, Congaree (replacing Mammoth Cave) and Black Canyon all
  read sensibly in en/de/fr.
- Step 5: seoInvariants/linkGraph/sitemap unchanged; full vitest green in all 3 timezones; bundle delta
  +49 bytes gzip.
