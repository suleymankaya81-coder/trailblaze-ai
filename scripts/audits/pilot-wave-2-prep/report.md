# pilot-wave-2-prep — read-only audit and proposal for wave 2

Branch: `pilot-wave-2-prep`, off latest `main` (which already has `pilot-wave-1` + `pilot-wave-1-fix`
merged, PR #40). **Read-only: `PLACE_TRUST_PILOT` is unchanged, no park is enabled, no production file is
touched.** The only new file is `scripts/audits/pilot-wave-2-prep/audit.test.ts`, a self-skipping vitest
script (`RUN_PILOT_WAVE2_PREP=1 npx vitest run scripts/audits/pilot-wave-2-prep/audit.test.ts`) that calls
the real `pilotGateStatusFromFiles`, `pilotContentFlags`, and a verbatim mirror of `pilotSearchText`'s
candidate builders (mirrored only because the real function refuses any slug outside `PLACE_TRUST_PILOT`,
which every candidate here correctly still is) — never a re-implementation of the gate logic itself. It
writes `dump.json` next to itself; this report is read from that dump.

## Headline finding

**None of the 20 proposed wave-2 parks pass the gate today, and neither does any other non-pilot park.**
Every park that currently passes is one of the 10 already in `PLACE_TRUST_PILOT`
(`src/data/park-facts/<slug>.json` exists for exactly those 10 and no others). The gate's criteria (c)
"sourced fees" and (d) "sourced campground" both read `park-facts/<slug>.json`, and that file simply does
not exist yet for any of the 51 other parks in `access-rules.json`. This is not a bug in the gate or in
this audit — it is the actual, current state of the data. Wave 2 cannot be *enabled* until someone with
network access produces `park-facts/<slug>.json` files from nps.gov/recreation.gov for these parks, the
same way the existing 10 were produced. Section 3 gives the exact shape to produce them in.

## 1. Full gate table — all 61 place slugs in `access-rules.json`

(60 NPS units; `seki` splits into `kings-canyon-national-park` + `sequoia-national-park`, kept as two
rows, matching `slugsFor()`'s existing override.) "Airport row" is the `airport-park.json` status:
`IATA` = has a row, `excluded` = fly-in/boat-only (no road connection, so not eligible for this
trust-pilot template at all), `needs_review` = flagged, blocks the row from being used, `absent` = no
entry at all (one park: `padre-island-national-seashore`, a National Seashore, never covered by
`airport-park.json`'s national-park-only scope).

| Slug | Airport row | Access rule | Sourced fees | Sourced campgrounds | Lodging block | `rv_limit` data | Passes gate? | Missing |
|---|---|---|---|---|---|---|---|---|
| acadia | BHB | not_required | ✅ | ✅ | — | ✅ | **yes** | — |
| arches-national-park | CNY | not_required | ✅ | ✅ | — | — | **yes** | — |
| badlands-national-park | RAP | none_listed | — | — | — | — | no | fees, campground |
| big-bend-national-park | MAF | not_required | — | — | — | — | no | fees, campground |
| biscayne-national-park | MIA | none_listed | — | — | — | — | no | fees, campground |
| black-canyon-of-the-gunnison | MTJ | not_required | — | — | — | — | no | fees, campground |
| bryce-canyon | CDC | not_required | — | — | — | — | no | fees, campground |
| canyonlands-national-park | CNY | not_required | — | — | — | — | no | fees, campground |
| capitol-reef-national-park | CNY | none_listed | — | — | — | — | no | fees, campground |
| carlsbad-caverns-national-park | CNM | required (timed_entry) | — | — | — | — | no | fees, campground |
| channel-islands-national-park | excluded | none_listed | — | — | — | — | no | **airport** (excluded), fees, campground |
| congaree-national-park | CAE | none_listed | — | — | — | — | no | fees, campground |
| crater-lake-national-park | MFR | not_required | — | — | — | — | no | fees, campground |
| cuyahoga-valley-national-park | CAK | none_listed | — | — | — | — | no | fees, campground |
| death-valley-national-park | LAS | not_required | — | — | — | — | no | fees, campground |
| denali-national-park | FAI | none_listed | — | — | — | — | no | fees, campground |
| dry-tortugas-national-park | excluded | none_listed | — | — | — | — | no | **airport** (excluded), fees, campground |
| everglades-national-park | MIA | none_listed | — | — | — | — | no | fees, campground |
| gates-of-the-arctic-national-park | excluded | not_required | — | — | — | — | no | **airport** (excluded), fees, campground |
| gateway-arch-national-park | STL | not_required | — | — | — | — | no | fees, campground |
| glacier | FCA | **conflict** | ✅ | ✅ | — | ✅ | **yes** | — |
| glacier-bay-national-park | GST | none_listed | — | — | — | — | no | fees, campground |
| grand-canyon | FLG | not_required | ✅ | ✅ | — | ✅ | **yes** | — |
| grand-teton | JAC | not_required | ✅ | ✅ | — | ✅ | **yes** | — |
| great-basin-national-park | needs_review | none_listed | — | — | — | — | no | **airport** (needs_review), fees, campground |
| great-sand-dunes-national-park | ALS | not_required | — | — | — | — | no | fees, campground |
| great-smoky-mountains | TYS | required (parking_tag) | ✅ | ✅ | — | — | **yes** | — |
| guadalupe-mountains-national-park | ELP | none_listed | — | — | — | — | no | fees, campground |
| haleakala-national-park | OGG (estimate) | required (timed_entry) | — | — | — | — | no | fees, campground |
| hawaii-volcanoes-national-park | ITO | none_listed | — | — | — | — | no | fees, campground |
| hot-springs-national-park | LIT | none_listed | — | — | — | — | no | fees, campground |
| indiana-dunes-national-park | ORD | none_listed | — | — | — | — | no | fees, campground |
| isle-royale-national-park | excluded | none_listed | — | — | — | — | no | **airport** (excluded), fees, campground |
| joshua-tree | PSP | not_required | — | — | — | — | no | fees, campground |
| katmai-national-park | excluded | none_listed | — | — | — | — | no | **airport** (excluded), fees, campground |
| kenai-fjords-national-park | ENA | not_required | — | — | — | — | no | fees, campground |
| kings-canyon-national-park | FAT | not_required | — | — | — | — | no | fees, campground |
| lake-clark-national-park | excluded | none_listed | — | — | — | — | no | **airport** (excluded), fees, campground |
| lassen-volcanic-national-park | RDD | not_required | — | — | — | — | no | fees, campground |
| mammoth-cave-national-park | SDF | none_listed | — | — | — | — | no | fees, campground |
| mesa-verde-national-park | CEZ | not_required | — | — | — | — | no | fees, campground |
| mount-rainier | SEA | not_required | — | — | — | — | no | fees, campground |
| new-river-gorge-national-park | BKW | none_listed | — | — | — | — | no | fees, campground |
| north-cascades-national-park | BLI | none_listed | — | — | — | — | no | fees, campground |
| olympic | SEA | none_listed | — | — | — | — | no | fees, campground |
| padre-island-national-seashore | **absent** | none_listed | — | — | — | — | no | **airport** (no row at all — National Seashore, out of `airport-park.json` scope), fees, campground |
| petrified-forest-national-park | needs_review | none_listed | — | — | — | — | no | **airport** (needs_review), fees, campground |
| pinnacles-national-park | MRY | not_required | — | — | — | — | no | fees, campground |
| redwood-national-and-state-parks | ACV | none_listed | — | — | — | — | no | fees, campground |
| rocky-mountain | DEN | required (timed_entry) | ✅ | ✅ | — | ✅ | **yes** | — |
| saguaro-national-park | TUS | none_listed | — | — | — | — | no | fees, campground |
| sequoia-national-park | FAT | not_required | — | — | — | — | no | fees, campground |
| shenandoah | CHO | none_listed | — | — | — | — | no | fees, campground |
| theodore-roosevelt-national-park | DIK | not_required | — | — | — | — | no | fees, campground |
| voyageurs-national-park | INL | none_listed | — | — | — | — | no | fees, campground |
| white-sands-national-park | ELP | not_required | — | — | — | — | no | fees, campground |
| wind-cave-national-park | RAP | none_listed | — | — | — | — | no | fees, campground |
| wrangell-st-elias-national-park | needs_review | none_listed | — | — | — | — | no | **airport** (needs_review), fees, campground |
| yellowstone | BZN | not_required | ✅ | ✅ | ✅ | ✅ | **yes** | — |
| yosemite | FAT | not_required | ✅ | ✅ | — | ✅ | **yes** | — |
| zion | SGU | not_required | ✅ | ✅ | — | ✅ | **yes** | — |

10 pass (the current `PLACE_TRUST_PILOT`), 51 fail — every failure is for the identical reason, a missing
`park-facts/<slug>.json` (plus, for 9 of the 51, a missing/blocked/absent airport row too).

## 2. Wave-2 proposal

**Proposed wave 2 (0 of the requested up to 20 pass today):** none of the 20 priority candidates pass the
gate. Every one fails on the same two criteria — (c) sourced fees and (d) sourced campgrounds — because no
`park-facts/<slug>.json` file exists for any of them yet. In priority order:

| Priority | Slug | Fails on | Airport row? |
|---|---|---|---|
| 1 | olympic | fees, campground | yes (SEA) |
| 2 | joshua-tree | fees, campground | yes (PSP) |
| 3 | bryce-canyon | fees, campground | yes (CDC) |
| 4 | mount-rainier | fees, campground | yes (SEA) |
| 5 | shenandoah | fees, campground | yes (CHO) |
| 6 | haleakala-national-park | fees, campground | yes (OGG, **estimate**) |
| 7 | hawaii-volcanoes-national-park | fees, campground | yes (ITO) |
| 8 | death-valley-national-park | fees, campground | yes (LAS, **estimate**) |
| 9 | canyonlands-national-park | fees, campground | yes (CNY) |
| 10 | capitol-reef-national-park | fees, campground | yes (CNY) |
| 11 | sequoia-national-park | fees, campground | yes (FAT) |
| 12 | kings-canyon-national-park | fees, campground | yes (FAT) |
| 13 | mesa-verde-national-park | fees, campground | yes (CEZ) |
| 14 | badlands-national-park | fees, campground | yes (RAP) |
| 15 | big-bend-national-park | fees, campground | yes (MAF) |
| 16 | everglades-national-park | fees, campground | yes (MIA) |
| 17 | denali-national-park | fees, campground | yes (FAI, **estimate**) |
| 18 | carlsbad-caverns-national-park | fees, campground | yes (CNM) |
| 19 | redwood-national-and-state-parks | fees, campground | yes (ACV) |
| 20 | crater-lake-national-park | fees, campground | yes (MFR) |

The good news for this list specifically: **every one of the 20 already has a usable airport row** (none
are in `airport-park.json`'s `excluded`/`needs_review` lists), so once a candidate's `park-facts` file is
produced, it needs nothing else to pass the gate. This list is therefore exactly the right priority order
to hand to whoever produces `park-facts` files next — each one is a single, self-contained unblock.

**Wave 3 (all other gate-passing parks): also empty today**, for the same reason — no park outside
`PLACE_TRUST_PILOT` has a `park-facts` file.

**Excluded (no road access, not eligible for this template regardless of park-facts):**

| Slug | Reason |
|---|---|
| channel-islands-national-park | fly-in/boat-only, no road connection |
| dry-tortugas-national-park | fly-in/boat-only, no road connection |
| gates-of-the-arctic-national-park | fly-in/boat-only, no road connection |
| isle-royale-national-park | fly-in/boat-only, no road connection |
| katmai-national-park | fly-in/boat-only, no road connection |
| lake-clark-national-park | fly-in/boat-only, no road connection |

**`needs_review` in `airport-park.json` (airport row exists but is held back pending review — see
airport-guide-3's report for why):**

| Slug | Reason |
|---|---|
| great-basin-national-park | flagged for review (task author) |
| petrified-forest-national-park | flagged for review (task author) |
| wrangell-st-elias-national-park | flagged for review (task author) |

**Out of scope entirely:** `padre-island-national-seashore` is a National Seashore, not a National Park —
it has no row in `airport-park.json` at all (that file's scope is national parks only) and was never a
candidate for this template.

## 3. What's missing, and the exact JSON shape to produce it

Every one of the 51 failing parks is missing the same thing: `src/data/park-facts/<slug>.json`. There is
no DB fallback for this — the gate reads only this static, committed file (`parkFacts.server.ts`
→ `parkFacts.ts`'s `validateParkFacts()`), by design (owner-reviewed, sourced data only, never a live
unreviewed DB read). A complete file must be produced from the park's own official nps.gov (fees, entry
statement, access/shuttle notes) and recreation.gov (campgrounds) pages, following the same two scripts
already used for the existing 10: `scripts/park-facts/{fetch,extract}.py`.

**Minimum fields to pass the gate** (criteria c + d only — lodging and `rv_limit` are optional extras
that unlock extra generated wording, not gate requirements):
- `fees.entries`: at least one `{label, price}` pair, each a `Fact<string>` sourced from
  `nps.gov/<unit>/planyourvisit/fees.htm` (or equivalent).
- `campgrounds`: at least one entry with a `name` fact and at least one other traveler fact beyond the
  name (season, reservation system/window, sites, hookups, dump_station or `rv_limit`), sourced from
  `recreation.gov` (or the park's own campground page).

**Every value in the file must be a `Fact<T>`** — `{value, source_url, retrieved_on, extraction}` — where
`source_url` is an `https://www.nps.gov/...` or `https://www.recreation.gov/...` URL and `retrieved_on` is
an ISO date; `validateParkFacts()` silently drops anything that does not have this shape, so a
near-complete file with one malformed fact loses only that fact, not the whole file. `extraction` is one
of `"parsed"` (a structured field, e.g. a price), `"verbatim"` (copied sentence, e.g. a quote) or
`"manual-from-source"`.

Full type (`src/lib/data/parkFacts.ts`):

```ts
type Fact<T> = { value: T; source_url: string; retrieved_on: string; extraction: "parsed" | "verbatim" | "manual-from-source" };

type ParkFacts = {
  schema_version: 1;
  slug: string;
  park: { code: string; name: string; nps_url: string };
  slugs: string[];
  fees?: {
    official_url: Fact<string>;
    entries: { label: Fact<string>; price: Fact<string>; detail?: Fact<string> }[];
    annual_pass?: { price: Fact<string>; detail?: Fact<string> };
    nonresident?: Fact<string>; requirement?: Fact<string>; pass_note?: Fact<string>;
  };
  entry?: { statement: Fact<string> };
  reservations: { id: string; name?: Fact<string>; covers?: Fact<string>; price?: Fact<string>; price_note?: Fact<string>;
    release?: Fact<string[]>; where_to_book?: Fact<string>; booking_note?: Fact<string>; official_url?: Fact<string>;
    without_reservation?: Fact<string>; vehicle_limit?: Fact<string> }[];
  campgrounds: { id: string; name: Fact<string>; season?: Fact<string>; reservation_system?: Fact<string>;
    reservation_window?: Fact<string>; rv_limit?: Fact<string>; hookups?: Fact<string>; dump_station?: Fact<string>;
    sites?: Fact<number>; official_url?: Fact<string> }[];
  access: { topic: "road" | "shuttle" | "hours"; text: Fact<string>; official_url: Fact<string> }[];
  lodging?: { official_url: Fact<string>; statement?: Fact<string>; advice?: Fact<string>; items: { name: Fact<string> }[] };
  retrieved_on: string;
};
```

A minimal, real, complete example for one fee entry and one campground (see
`src/data/park-facts/zion.json` for the full file — 3 fee entries, an entry statement, a permit
reservation, 3 campgrounds, 2 access notes, and a `sources[]` list with sha256 for every fetched page):

```json
{
 "schema_version": 1,
 "slug": "zion",
 "park": { "code": "zion", "name": "Zion National Park", "nps_url": "https://www.nps.gov/zion/" },
 "slugs": ["zion"],
 "fees": {
  "official_url": { "value": "https://www.nps.gov/zion/planyourvisit/fees.htm", "source_url": "https://www.nps.gov/zion/planyourvisit/fees.htm", "retrieved_on": "2026-11-30", "extraction": "parsed" },
  "entries": [
   { "label": { "value": "Private Vehicle", "source_url": "https://www.nps.gov/zion/planyourvisit/fees.htm", "retrieved_on": "2026-11-30", "extraction": "parsed" },
     "price": { "value": "$35.00", "source_url": "https://www.nps.gov/zion/planyourvisit/fees.htm", "retrieved_on": "2026-11-30", "extraction": "parsed" } }
  ]
 },
 "reservations": [],
 "campgrounds": [
  { "id": "272266", "name": { "value": "South Campground", "source_url": "https://www.recreation.gov/camping/campgrounds/272266", "retrieved_on": "2026-11-30", "extraction": "parsed" },
    "sites": { "value": 124, "source_url": "https://www.recreation.gov/camping/campgrounds/272266", "retrieved_on": "2026-11-30", "extraction": "parsed" } }
 ],
 "access": [],
 "retrieved_on": "2026-11-30"
}
```

This exact shape, filled in from each candidate's own nps.gov/recreation.gov pages (never invented, never
copied from another park), is what someone with network access needs to produce for each of the 20 wave-2
candidates before any of them can pass the gate.

## 4. Generated title/description preview for the 20 wave-2 candidates (en/de/fr)

Computed today, with the park's real airport row but **no park-facts file** (so `hasCampgrounds`,
`hasLodging` and `feeKind` are all false/`"none"`, and `hasRvRental` is false for lack of sourced
`rv_limit` data) — this is a preview of the mirror algorithm, shown to illustrate exactly how thin the
generated page text would be today, not a claim that these pages exist or will be enabled. No duplicates
(every string embeds the park's own name) and nothing is over-length.

| Slug | Title EN (len) | Description EN (len) | Flags |
|---|---|---|---|
| olympic | Olympic Trip Planner: SEA Airport, Car, Map (43) | Nearest airport: Seattle-Tacoma International Airport (SEA) for Olympic: route map and car rental. (98) | access rule **none_listed** |
| joshua-tree | Joshua Tree Trip Planner: PSP Airport, Car, Map (47) | Nearest airport: Palm Springs International Airport (PSP) for Joshua Tree: route map and car rental. (100) | — |
| bryce-canyon | Bryce Canyon Trip Planner: CDC Airport, Car, Map (48) | Nearest airport: Cedar City Regional Airport (CDC) for Bryce Canyon: route map and car rental. (94) | — |
| mount-rainier | Mount Rainier Trip Planner: SEA Airport, Car, Map (49) | Nearest airport: Seattle-Tacoma International Airport (SEA) for Mount Rainier: route map and car rental. (104) | — |
| shenandoah | Shenandoah Trip Planner: CHO Airport, Car, Map (46) | Nearest airport: Charlottesville–Albemarle Airport (CHO) for Shenandoah: route map and car rental. (98) | access rule **none_listed** |
| haleakala-national-park | Haleakala Trip Planner: OGG Airport, Car, Map (45) | Nearest airport: Kahului (OGG) for Haleakala: route map and car rental. (71) | airport **estimate** (editorial_estimate_2026-12-13); description is only 1 char above the 70-char minimum — will read as thin until fees/campgrounds land |
| hawaii-volcanoes-national-park | Hawaii Volcanoes Trip Planner: ITO Airport, Car, Map (52) | Nearest airport: Hilo International Airport (ITO) for Hawaii Volcanoes: route map and car rental. (97) | access rule **none_listed** |
| death-valley-national-park | Death Valley Trip Planner: LAS Airport, Car, Map (48) | Nearest airport: Harry Reid International (LAS) for Death Valley: route map and car rental. (91) | airport **estimate** |
| canyonlands-national-park | Canyonlands Trip Planner: CNY Airport, Car, Map (47) | Nearest airport: Canyonlands Regional Airport (CNY) for Canyonlands: route map and car rental. (94) | shares CNY airport with Capitol Reef — not a duplicate (park name differs) but worth noting if both are enabled together |
| capitol-reef-national-park | Capitol Reef Trip Planner: CNY Airport, Car, Map (48) | Nearest airport: Canyonlands Regional Airport (CNY) for Capitol Reef: route map and car rental. (95) | access rule **none_listed**; shares CNY with Canyonlands |
| sequoia-national-park | Sequoia Trip Planner: FAT Airport, Car, Map (43) | Nearest airport: Fresno Yosemite International Airport (FAT) for Sequoia: route map and car rental. (99) | shares FAT with Kings Canyon and Yosemite (already enabled) |
| kings-canyon-national-park | Kings Canyon Trip Planner: FAT Airport, Car, Map (48) | Nearest airport: Fresno Yosemite International Airport (FAT) for Kings Canyon: route map and car rental. (104) | shares FAT with Sequoia and Yosemite |
| mesa-verde-national-park | Mesa Verde Trip Planner: CEZ Airport, Car, Map (46) | Nearest airport: Cortez Municipal Airport (CEZ) for Mesa Verde: route map and car rental. (89) | — |
| badlands-national-park | Badlands Trip Planner: RAP Airport, Car, Map (44) | Nearest airport: Rapid City Regional Airport (RAP) for Badlands: route map and car rental. (90) | access rule **none_listed** |
| big-bend-national-park | Big Bend Trip Planner: MAF Airport, Car, Map (44) | Nearest airport: Midland International Air and Space Port (MAF) for Big Bend: route map and car rental. (103) | longest airport name in this list — watch this one once campgrounds/fees are added, it is the most likely to need the shorter-lead fallback |
| everglades-national-park | Everglades Trip Planner: MIA Airport, Car, Map (46) | Nearest airport: Miami International Airport (MIA) for Everglades: route map and car rental. (92) | access rule **none_listed** |
| denali-national-park | Denali Trip Planner: FAI Airport, Car, Map (42) | Nearest airport: Fairbanks International (FAI) for Denali: route map and car rental. (84) | airport **estimate**; access rule **none_listed**; **FR title is exactly 60/60 chars** — right at the limit already, will need the shorter candidate once any body clause is added |
| carlsbad-caverns-national-park | Carlsbad Caverns Trip Planner: CNM Airport, Car, Map (52) | Nearest airport: Cavern City Air Terminal (CNM) for Carlsbad Caverns: route map and car rental. (95) | — |
| redwood-national-and-state-parks | Redwood Trip Planner: ACV Airport, Car, Map (43) | Nearest airport: California Redwood Coast-Humboldt County Airport (ACV) for Redwood: route map and car rental. (110) | access rule **none_listed**; second-longest airport name in this list |
| crater-lake-national-park | Crater Lake Trip Planner: MFR Airport, Car, Map (47) | Nearest airport: Rogue Valley International-Medford Airport (MFR) for Crater Lake: route map and car rental. (108) | — |

**Clause-drop summary (all 20, identical reason):** every candidate drops "RV" (no sourced `rv_limit`),
"park campgrounds" (no sourced campground), "in-park lodges" (no sourced lodging — true of every wave-1
park except Yellowstone too) and the fee clause entirely (no sourced fee, and none of these 20 has a
`parking_tag` access rule either) — only the route-map clause and "car rental" survive. This is the single
biggest reason not to enable any of these yet even if the gate were loosened: the generated page text
would read as a bare stub until real fee/campground data lands.

**Access-rule flags** (none_listed = not stated on the NPS pages read; not a conflict, just ambiguous — 8
of 20): olympic, shenandoah, hawaii-volcanoes-national-park, capitol-reef-national-park,
badlands-national-park, everglades-national-park, denali-national-park,
redwood-national-and-state-parks. None of the 20 is a `conflict` row (Glacier, already enabled, remains
the only conflict row in the whole 61-park file).

**Airport-estimate flags** (`airport.source === "editorial_estimate_2026-12-13"`, not a live scheduled
drive-time figure — 3 of 20): haleakala-national-park, death-valley-national-park, denali-national-park.

**FAQ preview:** every candidate shows exactly 2 of the normal 3 FAQ questions ("Do I need a reservation
to enter {Park}?" and "Which airport should I fly into for {Park}?"); the fee question
("What does it cost to enter {Park}?") is dropped for all 20, for the same missing-fee-data reason.

**Duplicates / over-length:** none. Every title and description embeds the park's own unique name, so no
two are byte-identical even when two parks share an airport (Canyonlands/Capitol Reef share CNY; Sequoia/
Kings Canyon/Yosemite share FAT). Nothing exceeds 60 (title) or falls outside 70–160 (description) today
— but that is only because the body is currently this thin; Denali's French title is already at the 60-
character ceiling with zero body clauses, so it is the one to re-check first once its `park-facts` file
adds any wording.

## Verification

- `npx tsc --noEmit` — clean.
- `npx vitest run` (default TZ), `TZ=UTC`, `TZ=Europe/Istanbul` — all unchanged from `main` (this PR adds
  one self-skipping script and two report files; no production code changed, no existing test's behavior
  changed).
- `git diff main --stat` for this PR touches only `scripts/audits/pilot-wave-2-prep/*` — confirmed no file
  under `src/` is modified.
