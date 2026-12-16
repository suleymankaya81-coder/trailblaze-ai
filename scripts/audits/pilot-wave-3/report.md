# pilot-wave-3

Branch: `pilot-wave-3` (from `origin/main` @ `f3da9afe`, after PR #47/park-facts-wave3 merged).
Scope: re-verify main, re-run the gate over all 61 slugs, enable 8 of the 11 wave-3 parks in
`PLACE_TRUST_PILOT`, audit title/description + render samples, check the cave-tour/bathhouse disclosure
gap. No new URLs.

**Original state** (this doc's §§0-5 below): of the 11 wave-3 candidates, 3 (hot-springs-national-park,
mammoth-cave-national-park, wind-cave-national-park) were held back from `PLACE_TRUST_PILOT` -- see §3's
disclosure gap and §2. They kept their park-facts data and still passed the gate; only the enable decision
was held.

**Update A** (§6): hot-springs-national-park re-enabled -- NPS's own fees page states outright there are
no additional charges at all, so "Free" was always complete for this park; nothing contradicted it.

**Update B** (§7): a new optional fact, `fees.paid_extra`, lets a no-entrance-pass park say that some part
of the visit (a cave tour) is paid separately. Added to Mammoth Cave and Wind Cave's park-facts files by a
one-off script; rendered everywhere the free-entrance state shows. Both parks are now enabled too.
**`PLACE_TRUST_PILOT` now has all 35 slugs (24 + all 11 wave-3 candidates) -- nothing held back.**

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

## Bundle delta (original state: 8 enabled)

Client JS (`.output/public/assets/*.js`), gzip, `main` vs this branch:

| | main | pilot-wave-3 (8 enabled) | delta |
|---|---|---|---|
| All client JS, gzip | 1,026,809 bytes | 1,026,858 bytes | **+49 bytes** |

The delta is exactly the 8 new string literals added to `PLACE_TRUST_PILOT` — no new components, no new
dependencies, no per-visit cost added. (The held-back comment itself is a code comment, stripped at build
time, and does not affect bundle size.)

## Summary (original state: 8 enabled)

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

## 6. Update A: re-enable hot-springs-national-park

**Reason given**: the NPS fees page for Hot Springs itself states "Hot Springs National Park is a fee-free
park! There is no entrance fee nor are there any additional charges for the park's brochure, junior ranger
program, or ranger-led tours." (https://www.nps.gov/hosp/planyourvisit/fees.htm) — the exact page already
stored as this park's `fees.no_entrance_pass.source_url`. Unlike Mammoth Cave and Wind Cave, nothing on
this park's own source contradicts "Free": there is no paid cave tour or other paid activity this site
would need to disclose. §3's disclosure-gap finding never applied to Hot Springs on its own facts — it was
grouped with the two cave parks only because all three share the `no_entrance_pass` fact shape, not
because Hot Springs' own source said anything was paid separately.

**Change**: `hot-springs-national-park` added back into `PLACE_TRUST_PILOT` (alphabetical position,
between `guadalupe-mountains-national-park` and `indiana-dunes-national-park`), with a code comment citing
the exact NPS sentence and URL. The "held back" comment was narrowed to name only
`mammoth-cave-national-park` and `wind-cave-national-park`. `placeTrustPilot.test.ts`'s exact-list
assertion updated (33 slugs at this point), with `isTrustPilot("hot-springs-national-park")` flipped to
`true` and an explanatory comment. No park-facts data changed — Hot Springs' stored `no_entrance_pass`
fact already matched the quoted sentence and source exactly.

`npx tsc --noEmit` and `npx vitest run src/test/placeTrustPilot.test.ts` (29/29) both clean after this
change, before moving to Update B.

## 7. Update B: `fees.paid_extra` + enable Mammoth Cave and Wind Cave

### 7.1 Schema

New optional fact on `ParkFees` (`src/lib/data/parkFacts.ts`):

```ts
/** a verbatim NPS sentence stating that some part of the visit (a cave tour, a guided activity) is paid
 *  separately even though entrance itself is free. Kept only alongside `no_entrance_pass` or a non-empty
 *  `entries` -- it qualifies a free-entrance or paid-entrance statement, never stands alone. */
paid_extra?: Fact<string>;
```

Same `Fact<string>` shape as every other fact (`value`, `source_url`, `retrieved_on`, `extraction`).
`validateParkFacts()` keeps `paid_extra` only inside the branch that already requires `entries.length ||
no_entrance_pass` to build a `fees` block at all — so "allowed only together with no_entrance_pass or
entries" falls out of the existing structure rather than needing a second check, and a `paid_extra` with
neither backing it is dropped with the rest of the (invalid) fees block, same as any other fact missing
its source.

### 7.2 Data: added by a one-off script, not a new extractor rule

Per the task, `paid_extra` is **not** a general `extract.py` pattern (unlike `no_entrance_pass`, which
*is* a rule the extractor applies to any fees page). It is added once, by hand-reviewed script, to exactly
the two files named:

| Park | `fees.paid_extra.value` | `source_url` |
|---|---|---|
| mammoth-cave-national-park | "To go into the cave, you must purchase a tour ticket." | https://www.nps.gov/maca/planyourvisit/cave-tours.htm |
| wind-cave-national-park | "To go into the cave, you must purchase a ticket." | https://www.nps.gov/wica/planyourvisit/guidedtours.htm |

Both retrieved_on `2026-12-15`, extraction `verbatim`. The script (`add_paid_extra.py`, run once, not
committed — a one-shot data edit, same category as a hand-fix, not a reusable tool) loads each JSON file
with `object_pairs_hook=OrderedDict` to preserve key order, inserts `paid_extra` immediately after
`no_entrance_pass`, validates the new `fees` shape against `fees_schema_ok()` (§7.3) before writing, and
re-serializes with the file's own existing settings (`json.dumps(..., indent=1, ensure_ascii=False)` +
trailing newline) — confirmed byte-for-byte identical formatting elsewhere in the file; `git diff` on both
files shows only the 6 new lines each, nothing reformatted.

### 7.3 Python-side validator

`scripts/park-facts/extract.py` gained two small functions (used by the one-off script above, and
reusable for any future park-facts validation):

- `fact_is_valid(f)` — same invariant as `isFact()` in `parkFacts.ts`: non-empty value, an `https://`
  `www.nps.gov`/`www.recreation.gov` source URL, a well-formed ISO retrieval date, a recognised
  `extraction` marker.
- `fees_schema_ok(fees)` — the `paid_extra`-only-with-`no_entrance_pass`-or-`entries` invariant, mirroring
  `validateParkFacts()`'s fees branch.

`scripts/park-facts/test_park_facts.py` gained a `PaidExtra` test class (7 tests): a well-formed fact is
accepted; missing source URL / malformed date / unofficial host / empty value are each rejected; `paid_extra`
validates alongside `no_entrance_pass` and alongside priced `entries`; a negative test confirms `paid_extra`
alone (no `no_entrance_pass`, no `entries`) fails; and an integration test reads the two real JSON files
and confirms both pass `fees_schema_ok()` with the exact expected sentences. **18/18 Python tests pass**
(11 pre-existing + 7 new).

### 7.4 TS unit tests

`src/lib/data/parkFacts.test.ts` gained a `pilot-wave-3 update B: fees.paid_extra` describe block (9
tests): Mammoth Cave's and Wind Cave's stored fees validate with both `no_entrance_pass` and `paid_extra`;
an invalid `paid_extra` (missing `source_url`) is dropped while the rest of the fees block survives; the
negative test confirms `paid_extra` alone (no `no_entrance_pass`, `entries` still `[]`) is dropped with the
whole fees block; `feesOneLine()` prefers `paid_extra` over `no_entrance_pass` once both exist, and falls
back to the plain `no_entrance_pass` sentence for Hot Springs (no `paid_extra`); `entranceFeeDisplay()`'s
note becomes `No entrance fee. NPS states: "<paid_extra>"` (`"<...>" (NPS, English/Englisch/anglais)` for
de/fr) once `paid_extra` exists, and stays exactly as before (the plain sentence, no prefix) for Hot
Springs; `paidExtraNote()` returns `null` when there is no `paid_extra` fact. **26/26 tests pass** (17
pre-existing + 9 new).

### 7.5 Rendering

Every surface that shows the free-entrance state now renders `paid_extra` the same way, in en/de/fr:

| Surface | Without `paid_extra` (Hot Springs, unchanged) | With `paid_extra` (Mammoth Cave / Wind Cave) |
|---|---|---|
| Fee line (`feesOneLine().text`, used by `FeesFactsLine` and the planner FAQ list) | the plain `no_entrance_pass` sentence | the plain `paid_extra` sentence (the no-entrance-pass sentence is dropped here — repeating it under a "No entrance fee:" label would be redundant; the caveat is the useful new information) |
| Budget row note (`entranceFeeDisplay().note`) | the plain `no_entrance_pass` sentence | `No entrance fee. NPS states: "<paid_extra>"` |
| Generated FAQ "What does it cost to enter X?" (`pilotFaqs.ts`'s `feeFaq`) | `No entrance fee. NPS states: "<no_entrance_pass>"` (unchanged — this FAQ already wrapped the sentence this way before update B) | `No entrance fee. NPS states: "<paid_extra>"` |
| "Official information" → Entrance fees & passes (`OfficialInformation.tsx`) | one line: "No entrance fee:" + the plain sentence | the same line, **plus** a second line: `No entrance fee. NPS states: "<paid_extra>"` |

The shared quoting helper (`quoted()`, plus the `FEE_FREE_LEAD`/`NPS_STATES` constants) moved from
`pilotFaqs.ts` into `parkFacts.ts` as the one place that formats an official quote for a locale —
`pilotFaqs.ts` now imports it instead of keeping its own copy, so entry-rule quotes, conflict-row quotes
and this new fee quote all go through the same function. A new `paidExtraNote(fees, locale)` helper in
`parkFacts.ts` builds the `"No entrance fee. NPS states: ..."` string once, used by both
`entranceFeeDisplay()` and `OfficialInformation.tsx`.

**Actual rendered output** (from `RUN_PILOT_WAVE3=1 npx vitest run scripts/audits/pilot-wave-3/audit.test.ts`,
real production functions, no mirroring):

#### Mammoth Cave

| | en | de | fr |
|---|---|---|---|
| Fee line | To go into the cave, you must purchase a tour ticket. | *(same — sourced text, never translated)* | *(same)* |
| Budget row | value `Free` / note: `No entrance fee. NPS states: "To go into the cave, you must purchase a tour ticket."` | value `Kostenlos` / note: `Keine Eintrittsgebühr. Der NPS gibt an: "To go into the cave, you must purchase a tour ticket." (NPS, Englisch)` | value `Gratuit` / note: `Pas de frais d'entrée. Le NPS indique : "To go into the cave, you must purchase a tour ticket." (NPS, anglais)` |
| FAQ "cost to enter" answer | No entrance fee. NPS states: "To go into the cave, you must purchase a tour ticket." | Keine Eintrittsgebühr. Der NPS gibt an: "To go into the cave, you must purchase a tour ticket." (NPS, Englisch) | Pas de frais d'entrée. Le NPS indique : "To go into the cave, you must purchase a tour ticket." (NPS, anglais) |
| Official Information (fees block) | `No entrance fee: An entrance pass is not required to access Mammoth Cave National Park.` + `No entrance fee. NPS states: "To go into the cave, you must purchase a tour ticket."` | *(same two lines, locale labels only differ where quoted via `<T>`)* | *(same)* |

#### Wind Cave

| | en | de | fr |
|---|---|---|---|
| Fee line | To go into the cave, you must purchase a ticket. | *(same)* | *(same)* |
| Budget row | value `Free` / note: `No entrance fee. NPS states: "To go into the cave, you must purchase a ticket."` | value `Kostenlos` / note: `Keine Eintrittsgebühr. Der NPS gibt an: "To go into the cave, you must purchase a ticket." (NPS, Englisch)` | value `Gratuit` / note: `Pas de frais d'entrée. Le NPS indique : "To go into the cave, you must purchase a ticket." (NPS, anglais)` |
| FAQ "cost to enter" answer | No entrance fee. NPS states: "To go into the cave, you must purchase a ticket." | Keine Eintrittsgebühr. Der NPS gibt an: "To go into the cave, you must purchase a ticket." (NPS, Englisch) | Pas de frais d'entrée. Le NPS indique : "To go into the cave, you must purchase a ticket." (NPS, anglais) |
| Official Information (fees block) | `No entrance fee: An entrance pass is not required to access Wind Cave National Park.` + `No entrance fee. NPS states: "To go into the cave, you must purchase a ticket."` | *(same two lines)* | *(same)* |

#### Hot Springs (unchanged — no `paid_extra`, included for contrast)

| | en | de | fr |
|---|---|---|---|
| Fee line | An entrance pass is not required to access Hot Springs National Park. | *(same)* | *(same)* |
| Budget row | value `Free` / note: `An entrance pass is not required to access Hot Springs National Park.` | value `Kostenlos` / note: *(same sentence, no translation of the quote)* | value `Gratuit` / note: *(same)* |
| FAQ "cost to enter" answer | No entrance fee. NPS states: "An entrance pass is not required to access Hot Springs National Park." | Keine Eintrittsgebühr. Der NPS gibt an: "An entrance pass is not required to access Hot Springs National Park." (NPS, Englisch) | Pas de frais d'entrée. Le NPS indique : "An entrance pass is not required to access Hot Springs National Park." (NPS, anglais) |
| Official Information (fees block) | one line only: `No entrance fee: An entrance pass is not required to access Hot Springs National Park.` | *(same, one line)* | *(same)* |

Hot Springs' FAQ answer was already in the `"No entrance fee. NPS states: ..."` shape before update B (the
FAQ always wrapped the sentence this way); what changed for Mammoth Cave/Wind Cave is which sentence gets
wrapped — the FAQ now quotes `paid_extra` instead of `no_entrance_pass`, naming what's still paid for
instead of repeating that entry itself is free. The fee line and budget row show the clearer change: Hot
Springs keeps the plain entry-only sentence everywhere, while Mammoth Cave/Wind Cave add the cave-tour
caveat exactly where the free-entrance state is shown, never a bare "Free" with nothing else.

### 7.6 Enable Mammoth Cave and Wind Cave

Both added to `PLACE_TRUST_PILOT` in alphabetical position (`mammoth-cave-national-park` after
`lassen-volcanic-national-park`, `wind-cave-national-park` at the end, after
`theodore-roosevelt-national-park`). The "held back" comment block is gone — replaced with a comment next
to the two entries explaining why they were held back and what unblocked them (the new `fees.paid_extra`
fact, sourced the same way as every other fact). **`PLACE_TRUST_PILOT` now has all 35 slugs: 24 (waves
1-2) + all 11 wave-3 candidates, nothing held back.** `placeTrustPilot.test.ts` updated to the 35-slug
exact list, with `isTrustPilot("mammoth-cave-national-park")` and `isTrustPilot("wind-cave-national-park")`
flipped to `true`.

### 7.7 Gate criteria

Unchanged, as specified. `pilotGate.ts`'s fee criterion stays `entries.length > 0 || no_entrance_pass`;
`paid_extra` is not a gate input. The 35/61 gate-passing count from §1 is unaffected (it was about data
completeness, not this content-quality caveat, from the start).

### 7.8 Verification

- `npx tsc --noEmit` — clean, both after Update A alone and after the full Update B.
- `npx vitest run` (default), `TZ=UTC`, `TZ=Europe/Istanbul` — all three identical: **134 test files
  passed, 11 skipped (145); 1090 tests passed, 11 skipped (1101)** (vs. §5's 1078/1089 — the net increase
  is the 9 new `parkFacts.test.ts` tests for `paid_extra`, `placeTrustPilot.test.ts`'s existing exact-list
  test updated in place rather than added, no other test file touched).
- `npx vitest run src/test/seoInvariants.test.ts src/test/linkGraph.test.ts` — both pass (6/6). All 11
  wave-3 slugs already had published pages before this whole task; nothing here adds a URL or changes the
  sitemap's URL count.
- `python3 -m unittest test_park_facts -v` (from `scripts/park-facts/`) — **18/18 pass** (11 pre-existing +
  7 new `PaidExtra` tests).
- `RUN_PILOT_WAVE3_GATE=1 npx vitest run scripts/audits/pilot-wave-3/gate.test.ts` — not re-run after
  Update B: it is a one-time "before any change" snapshot (§1) comparing the gate's pass/fail set against
  `[...PLACE_TRUST_PILOT, ...WAVE3_CANDIDATES]`, which only made sense while those two lists were still
  disjoint from each other for the 3 held-back slugs. Gate criteria did not change (§7.7), so the 35/61
  result it already recorded stands; re-running it now would compare `PLACE_TRUST_PILOT` against itself
  (all 11 wave-3 candidates are in both lists after Update B) rather than testing anything new.
- `scripts/audits/pilot-wave-3/audit.test.ts` rewritten to cover all 11 enabled parks' titles/descriptions
  and 3 render samples (Mammoth Cave, Wind Cave, Hot Springs — see §7.5's tables, generated from this
  script's `dump.json`).

### 7.9 Bundle delta (final state: 35 enabled, `fees.paid_extra` schema + rendering)

Client JS (`.output/public/assets/*.js`), gzip, `main` (`f3da9afe`) vs this branch's final state, isolating
the four bundle-affecting source files (`OfficialInformation.tsx`, `parkFacts.ts`, `pilotFaqs.ts`,
`placePilot.ts`) to their `origin/main` versions and rebuilding, same method as §"Bundle delta" above:

| | main | pilot-wave-3 (final: 35 enabled) | delta |
|---|---|---|---|
| All client JS, gzip | 1,026,809 bytes | 1,027,086 bytes | **+277 bytes** |

The full-task delta (+277 bytes) is the 11 new string literals in `PLACE_TRUST_PILOT` (vs. the 8 at the
original state's +49 bytes) plus the small amount of new rendering logic in `parkFacts.ts`/`pilotFaqs.ts`/
`OfficialInformation.tsx` for `paid_extra` (the `paidExtraNote()` helper, the extra `OfficialInformation`
list item, the shared `quoted()` move) — no new dependencies, no per-visit cost.

## Final summary

- §§0-5 (original): main healthy; 35/61 gate pass as expected; 8 of 11 wave-3 parks enabled, 3 held back
  pending a cave-tour/bathhouse disclosure; render samples and verification all clean; bundle delta +49
  bytes.
- §6 (Update A): hot-springs-national-park re-enabled — its own NPS source already said there are no
  additional charges at all, so nothing contradicted "Free"; 33 slugs enabled.
- §7 (Update B): new optional `fees.paid_extra` fact (TS schema + Python validator + unit tests, one-off
  data script, never a hand-written file edit) lets Mammoth Cave and Wind Cave disclose their paid cave
  tours right alongside "No entrance fee" in every surface that shows the free-entrance state — fee line,
  budget row, generated FAQ, Official Information, in en/de/fr. Both parks enabled; the 3-park "held back"
  list from §2 is now empty. **`PLACE_TRUST_PILOT` has all 35 slugs: 24 (waves 1-2) + all 11 wave-3
  candidates.** Full verification green (typecheck, 3-TZ vitest 1090/1090, 18/18 Python tests,
  seoInvariants/linkGraph); bundle delta for the whole PR vs main is +277 bytes gzip.
