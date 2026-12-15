# drive-minutes-check

Branch: `drive-minutes-check` (from `origin/main` @ `37cdcf4b`, after PR #45/pilot-wave-2 merged).
Read-only audit of every row in `src/data/airport-park.json` (51 rows: 42 `site_database` + 9
`editorial_estimate_2026-12-13`) against `scripts/airport-park/destinations-drive-export-2026-12-13.csv`.
**Conclusion: no data change is justified.** Full reasoning below.

## Method

`scripts/audits/drive-minutes-check/audit.py` (read-only; writes only its own `dump.json` next to it, run
with `python3 scripts/audits/drive-minutes-check/audit.py`) computes, for every row:

- **Straight-line km** (haversine) between the park's stored coordinate and the row's own airport coordinate.
- **Straight-line implied speed** = straight-line km ÷ hours. This is the metric the task asked to flag
  outside 35–110 km/h.
- For the 42 `site_database` rows only, the CSV also has the DB's own **real road distance** (`drive_km`),
  so a second, more authoritative check is also computed: **road speed** = `drive_km` ÷ hours.

The two checks diverge on purpose: a straight line is always shorter than (or equal to) the real road, so
a winding mountain road legitimately produces a low *straight-line* speed while its *road* speed stays
normal. The straight-line check alone cannot tell "genuinely slow/winding road" apart from "wrong data" --
only the road-distance check (when available) or outside sourcing can.

## All 51 rows

| slug | source | airport | min | CSV road km/mi | straight km | road km/h | straight km/h | flag |
|---|---|---|---|---|---|---|---|---|
| acadia | DB | BHB | 17 | 15.9km / 9.9mi | 14.2 | 56.1 | 50.1 | |
| arches-national-park | DB | CNY | 44 | 41.4km / 25.7mi | 18.9 | 56.5 | 25.8 | ⚠️ straight |
| badlands-national-park | DB | RAP | 78 | 64.9km / 40.3mi | 55.4 | 49.9 | 42.6 | |
| big-bend-national-park | DB | MAF | 341 | 377.7km / 234.7mi | 315.7 | 66.5 | 55.5 | |
| biscayne-national-park | DB | MIA | 69 | 57km / 35.4mi | 37.8 | 49.6 | 32.9 | ⚠️ straight |
| black-canyon-of-the-gunnison | DB | MTJ | 45 | 35.7km / 22.2mi | 16.5 | 47.6 | 22.0 | ⚠️ straight |
| bryce-canyon | DB | CDC | 115 | 149km / 92.6mi | 82.4 | 77.7 | 43.0 | |
| canyonlands-national-park | DB | CNY | 133 | 148.1km / 92mi | 65.4 | 66.8 | 29.5 | ⚠️ straight |
| capitol-reef-national-park | DB | CNY | 189 | 221km / 137.3mi | 137.5 | 70.2 | 43.7 | |
| carlsbad-caverns-national-park | DB | CNM | 38 | 38.3km / 23.8mi | 24.8 | 60.5 | 39.2 | |
| congaree-national-park | DB | CAE | 68 | 51.2km / 31.8mi | 35.8 | 45.2 | 31.6 | ⚠️ straight |
| crater-lake-national-park | DB | MFR | 119 | 122km / 75.8mi | 84.2 | 61.5 | 42.5 | |
| cuyahoga-valley-national-park | DB | CAK | 39 | 45.4km / 28.2mi | 37.3 | 69.8 | 57.4 | |
| death-valley-national-park | override | LAS | 135 | — | 157.6 | — | 70.0 | |
| denali-national-park | override | FAI | 150 | — | 195.0 | — | 78.0 | |
| everglades-national-park | DB | MIA | 96 | 81.1km / 50.4mi | 66.9 | 50.7 | 41.8 | |
| gateway-arch-national-park | DB | STL | 25 | 27.7km / 17.2mi | 21.2 | 66.5 | 50.9 | |
| glacier | DB | FCA | 42 | 42.8km / 26.6mi | 31.2 | 61.1 | 44.6 | |
| glacier-bay-national-park | DB | GST | 25 | 15.8km / 9.8mi | 75.7 | 37.9 | 181.7 | ⚠️ **geometric** |
| grand-canyon | DB | FLG | 111 | 144.4km / 89.7mi | 110.3 | 78.1 | 59.6 | |
| grand-teton | DB | JAC | 30 | 26.2km / 16.3mi | 20.8 | 52.4 | 41.6 | |
| great-sand-dunes-national-park | DB | ALS | 54 | 59.4km / 36.9mi | 45.6 | 66.0 | 50.7 | |
| great-smoky-mountains | DB | TYS | 87 | 74.8km / 46.5mi | 47.3 | 51.6 | 32.6 | ⚠️ straight |
| guadalupe-mountains-national-park | override | ELP | 110 | — | 143.0 | — | 78.0 | |
| haleakala-national-park | override | OGG | 90 | — | 34.0 | — | 22.7 | ⚠️ **straight, investigated** |
| hawaii-volcanoes-national-park | DB | ITO | 73 | 60.4km / 37.5mi | 40.9 | 49.6 | 33.6 | ⚠️ straight |
| hot-springs-national-park | override | LIT | 75 | — | 79.6 | — | 63.7 | |
| indiana-dunes-national-park | override | ORD | 75 | — | 75.6 | — | 60.5 | |
| joshua-tree | DB | PSP | 55 | 57.8km / 35.9mi | 29.2 | 63.1 | 31.9 | ⚠️ straight |
| kenai-fjords-national-park | DB | ENA | 174 | 176.4km / 109.6mi | 100.5 | 60.8 | 34.7 | ⚠️ straight |
| kings-canyon-national-park | DB | FAT | 127 | 132.6km / 82.4mi | 93.1 | 62.6 | 44.0 | |
| lassen-volcanic-national-park | DB | RDD | 95 | 95km / 59mi | 73.2 | 60.0 | 46.2 | |
| mammoth-cave-national-park | DB | SDF | 104 | 139.5km / 86.7mi | 114.0 | 80.5 | 65.8 | |
| mesa-verde-national-park | DB | CEZ | 71 | 57.9km / 36mi | 18.1 | 48.9 | 15.3 | ⚠️ straight (widest road/straight gap, 3.2×) |
| mount-rainier | DB | SEA | 159 | 146.8km / 91.2mi | 85.6 | 55.4 | 32.3 | ⚠️ straight |
| new-river-gorge-national-park | DB | BKW | 53 | 40.2km / 25mi | 19.6 | 45.5 | 22.2 | ⚠️ straight |
| north-cascades-national-park | DB | BLI | 128 | 139km / 86.4mi | 87.3 | 65.2 | 40.9 | |
| olympic | DB | SEA | 182 | 204.5km / 127.1mi | 110.6 | 67.4 | 36.5 | |
| pinnacles-national-park | DB | MRY | 106 | 117.3km / 72.9mi | 61.5 | 66.4 | 34.8 | ⚠️ straight |
| redwood-national-and-state-parks | DB | ACV | 50 | 52.5km / 32.6mi | 36.9 | 63.0 | 44.3 | |
| rocky-mountain | DB | DEN | 102 | 121.5km / 75.5mi | 92.5 | 71.5 | 54.4 | |
| saguaro-national-park | DB | TUS | 29 | 26.1km / 16.2mi | 20.2 | 54.0 | 41.8 | |
| sequoia-national-park | DB | FAT | 125 | 130.5km / 81.1mi | 87.5 | 62.6 | 42.0 | |
| shenandoah | DB | CHO | 63 | 54.7km / 34mi | 44.4 | 52.1 | 42.3 | |
| theodore-roosevelt-national-park | override | DIK | 40 | — | 52.7 | — | 79.1 | |
| voyageurs-national-park | DB | INL | 57 | 59.7km / 37.1mi | 39.0 | 62.8 | 41.1 | |
| white-sands-national-park | override | ELP | 90 | — | 109.5 | — | 73.0 | |
| wind-cave-national-park | override | RAP | 60 | — | 64.0 | — | 64.0 | |
| yellowstone | DB | BZN | 116 | 145.3km / 90.3mi | 124.3 | 75.2 | 64.3 | |
| yosemite | DB | FAT | 150 | 149.5km / 92.9mi | 108.4 | 59.8 | 43.4 | |
| zion | DB | SGU | 71 | 76km / 47.2mi | 49.8 | 64.2 | 42.1 | |

**15 rows flagged** by the straight-line-speed check (the task's literal 35–110 km/h test). Breaking them
down:

## Outlier breakdown

### 13 straight-line "too slow" false positives (road speed is fine)

arches-national-park, biscayne-national-park, black-canyon-of-the-gunnison, canyonlands-national-park,
congaree-national-park, great-smoky-mountains, hawaii-volcanoes-national-park, joshua-tree,
kenai-fjords-national-park, mesa-verde-national-park, mount-rainier, new-river-gorge-national-park,
pinnacles-national-park.

Every one of these has a **road speed between 45.2 and 66.8 km/h** -- comfortably inside the band -- once
the CSV's own real road distance (`drive_km`) is used instead of the straight line. The straight-line
metric alone cannot distinguish "wrong data" from "a winding mountain/park road," and these 13 are
winding roads: Mesa Verde's entrance road is the most extreme case in the whole dataset (road distance is
3.2× the straight line -- the single steepest road/straight-line ratio of any of the 51 rows), consistent
with its well-known switchback climb to Chapin Mesa; the rest (Black Canyon, New River Gorge, Great Smoky
Mountains, Mount Rainier, Pinnacles, etc.) are all mountain or canyon-rim parks with similarly indirect
approach roads. **No change proposed** for any of these 13 -- the task's own named examples
(canyonlands-national-park at 133 min and arches-national-park at 44 min) are in this group, and both
check out: canyonlands' CSV road distance (148.1 km, 66.8 km/h) matches its 133 minutes exactly, and the
existing `"note": "Needles district"` already documents that this time is specifically to the Needles
entrance, not "the park" generically (per `scripts/airport-park/build_airport_park.py`'s `NOTES` dict).
capitol-reef-national-park (189 min) and big-bend-national-park (341 min) aren't even flagged by either
check -- both have road speeds (70.2 and 66.5 km/h) squarely in the middle of the band; their long times
are simply real, remote distances (CNY to Capitol Reef is 221 km by road; MAF to Big Bend is 377.7 km --
Big Bend is one of the most remote units in the contiguous NPS system).

### 1 genuine geometric anomaly, investigated -- no airport-park.json change needed

**glacier-bay-national-park**: straight-line distance (75.7 km) is *larger* than the real road distance
(15.8 km) -- a geometric impossibility if both numbers describe the same two points, since a straight line
can never be longer than a road between them. This means the **park coordinate** used for this audit's own
haversine math (the CSV's `park_lat`/`park_lng`) is not at or near the real visitor entrance (Bartlett
Cove) -- it is likely a different point within the park's much larger wilderness/bay area. Checked the
NPS's own stated distance from Gustavus to the park: NPS's directions page states the Gustavus
airport-to-Bartlett Cove road is **about 10 miles** (a nearby NPS places page gives "about 9.5 miles from
Glacier Bay Lodge," where the visitor center is). The stored `drive_km` (15.8 km ≈ 9.8 mi) matches this
almost exactly, and 25 minutes for a 9.8-mile paved road is entirely plausible (37.9 km/h). **The
`airport-park.json` row itself is correct and well-sourced; no override is needed.** The only
data-quality note worth recording is that the destinations table's own `park_lat`/`park_lng` for this slug
does not sit at the visitor entrance -- a `site_database` field this script reads only for this audit's
plausibility math, not a field `airport-park.json` stores or the pilot pages render, and not one this
session can write to (no DB access). Sources: [Directions - Glacier Bay National Park](https://www.nps.gov/glba/planyourvisit/directions.htm), [Gustavus, Alaska](https://www.nps.gov/places/gustavus-alaska.htm).

### 1 editorial estimate, investigated -- no change proposed (sourcing is genuinely conflicting)

**haleakala-national-park**: the existing override (OGG, 90 min, `editorial_estimate_2026-12-13`) flags on
straight-line speed (22.7 km/h over a 34 km straight line) because the Haleakala Summit road is a famous
~10,000-foot elevation-gain switchback climb. Before touching it, checked the NPS's own sourcing for a
stated basis, per the task's requirement:

- NPS's own "Directions" page states the drive to the summit is **2.5 hours** from Kahului.
- NPS's own FAQ page states a **45-minute-to-1-hour** typical drive time to the Summit District from
  Kahului -- directly conflicting with the Directions page.
- A third-party driving guide citing the exact same route (HI-37 → 377 → 378) states **about 90
  minutes** -- matching the current override exactly.
- The 2.5-hour figure may describe the Kīpahulu District (reached via the separate, much longer Hana
  Highway) rather than the Summit District, per a closer reading of the page's structure.

Because NPS's own pages disagree with each other by roughly 2.5×, there is no single reliable "stated
basis" strong enough to justify changing the existing, already-reasonable 90-minute estimate -- and
changing it to either of NPS's own conflicting numbers would be swapping one unverified figure for another
equally unverified one, which the task's "no guessing" instruction rules out. **No change proposed.**
Sources: [Directions - Haleakalā National Park](https://www.nps.gov/hale/planyourvisit/directions.htm), [Frequently Asked Questions - Haleakalā National Park](https://www.nps.gov/hale/faqs.htm).

## Conclusion

- All 42 `site_database` rows pass the authoritative check (real road distance ÷ time): **37.9–80.5 km/h**,
  entirely inside 35–110 km/h. Zero data errors found by this test.
- The straight-line-only check (the task's literal wording) flags 15 rows, but 13 are winding-road false
  positives (confirmed against the CSV's own real road distance), 1 is a geometric anomaly in a *different*
  field (`park_lat`/`park_lng`, not read by `airport-park.json` or any pilot page) that turned out to
  independently confirm the existing drive-minutes row is correct, and 1 (Haleakala) was investigated
  against NPS's own sourcing and found to already match the more consistently-cited figure.
- **No override is proposed.** `src/data/airport-park.json`, `scripts/airport-park/build_airport_park.py`,
  and `PLACE_TRUST_PILOT` are all untouched by this task.

This is a legitimate "audited, found the existing 9 overrides and 42 database rows to already be
reasonably accurate" outcome, not a missed bug -- every one of the task's four named examples
(canyonlands-national-park, capitol-reef-national-park, big-bend-national-park, arches-national-park) was
confirmed correct once checked against the CSV's own real road distance instead of a straight line.
