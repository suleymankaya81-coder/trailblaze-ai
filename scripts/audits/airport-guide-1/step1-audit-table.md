# airport-guide-1 STEP 1 audit: what the repo already has per park

All 59 national parks from `src/data/access-rules.json` (Padre Island excluded, per task). "Airports
found" lists only `corridors.ts`/`corridors.more.ts` gateway codes that happen to name one of this park's
slugs as a loop stop -- **these are the loop's own entry-city airport for an international, multi-park
road trip, not a computed nearest airport to this specific park**, and the corridor data has no
drive-minutes or distance field for any leg at all. No file in the repo stores a (park, airport,
drive-minutes-or-distance) triple for any US national park -- see the full report (`report.md`) for why:
`fly-and-drive` data lives only in the DB (empty for every US park in the offline repo mirror),
`destination-geo.json` has no airports, `nearby.json` lists nearby *places* not airports, and
`airports-scheduled.json` is a global airport master list with no park association. Full reasoning in
`report.md`.

| Park (nps_code) | Airports found (IATA, name) | Drive minutes/distance available? | Source file |
|---|---|---|---|
| acadia (acad) | BOS (via new-england-acadia-from-boston) | No | src/lib/seo/corridors.ts / corridors.more.ts (gateway code; not the parks own nearest airport) |
| arches-national-park (arch) | SLC (via utah-mighty-5-from-salt-lake-city) | No | src/lib/seo/corridors.ts / corridors.more.ts (gateway code; not the parks own nearest airport) |
| badlands-national-park (badl) | RAP (via black-hills-badlands-from-rapid-city) | No | src/lib/seo/corridors.ts / corridors.more.ts (gateway code; not the parks own nearest airport) |
| big-bend-national-park (bibe) | AUS (via texas-hill-country-big-bend-from-austin) | No | src/lib/seo/corridors.ts / corridors.more.ts (gateway code; not the parks own nearest airport) |
| biscayne-national-park (bisc) | none found | No | — |
| black-canyon-of-the-gunnison (blca) | DEN (via southern-colorado-from-denver) | No | src/lib/seo/corridors.ts / corridors.more.ts (gateway code; not the parks own nearest airport) |
| bryce-canyon (brca) | LAS (via grand-circle-from-las-vegas)<br> SLC (via utah-mighty-5-from-salt-lake-city) | No | src/lib/seo/corridors.ts / corridors.more.ts (gateway code; not the parks own nearest airport) |
| canyonlands-national-park (cany) | SLC (via utah-mighty-5-from-salt-lake-city) | No | src/lib/seo/corridors.ts / corridors.more.ts (gateway code; not the parks own nearest airport) |
| capitol-reef-national-park (care) | SLC (via utah-mighty-5-from-salt-lake-city) | No | src/lib/seo/corridors.ts / corridors.more.ts (gateway code; not the parks own nearest airport) |
| carlsbad-caverns-national-park (cave) | none found | No | — |
| channel-islands-national-park (chis) | none found | No | — |
| congaree-national-park (cong) | none found | No | — |
| crater-lake-national-park (crla) | PDX (via oregon-wonders-from-portland) | No | src/lib/seo/corridors.ts / corridors.more.ts (gateway code; not the parks own nearest airport) |
| cuyahoga-valley-national-park (cuva) | none found | No | — |
| death-valley-national-park (deva) | none found | No | — |
| denali-national-park (dena) | ANC (via alaska-glaciers-denali-from-anchorage) | No | src/lib/seo/corridors.ts / corridors.more.ts (gateway code; not the parks own nearest airport) |
| dry-tortugas-national-park (drto) | none found | No | — |
| everglades-national-park (ever) | none found | No | — |
| gates-of-the-arctic-national-park (gaar) | none found | No | — |
| gateway-arch-national-park (jeff) | none found | No | — |
| glacier (glac) | none found | No | — |
| glacier-bay-national-park (glba) | none found | No | — |
| grand-canyon (grca) | LAS (via grand-circle-from-las-vegas)<br> PHX (via arizona-red-rocks-from-phoenix) | No | src/lib/seo/corridors.ts / corridors.more.ts (gateway code; not the parks own nearest airport) |
| grand-teton (grte) | BZN (via greater-yellowstone-from-bozeman) | No | src/lib/seo/corridors.ts / corridors.more.ts (gateway code; not the parks own nearest airport) |
| great-basin-national-park (grba) | none found | No | — |
| great-sand-dunes-national-park (grsa) | DEN (via southern-colorado-from-denver) | No | src/lib/seo/corridors.ts / corridors.more.ts (gateway code; not the parks own nearest airport) |
| great-smoky-mountains (grsm) | ATL (via smokies-blue-ridge-from-atlanta) | No | src/lib/seo/corridors.ts / corridors.more.ts (gateway code; not the parks own nearest airport) |
| guadalupe-mountains-national-park (gumo) | none found | No | — |
| haleakala-national-park (hale) | none found | No | — |
| hawaii-volcanoes-national-park (havo) | none found | No | — |
| hot-springs-national-park (hosp) | none found | No | — |
| indiana-dunes-national-park (indu) | none found | No | — |
| isle-royale-national-park (isro) | none found | No | — |
| joshua-tree (jotr) | LAX (via southern-california-desert-from-los-angeles) | No | src/lib/seo/corridors.ts / corridors.more.ts (gateway code; not the parks own nearest airport) |
| katmai-national-park (katm) | none found | No | — |
| kenai-fjords-national-park (kefj) | ANC (via alaska-glaciers-denali-from-anchorage) | No | src/lib/seo/corridors.ts / corridors.more.ts (gateway code; not the parks own nearest airport) |
| kings-canyon-national-park (seki) | none found | No | — |
| lake-clark-national-park (lacl) | none found | No | — |
| lassen-volcanic-national-park (lavo) | none found | No | — |
| mammoth-cave-national-park (maca) | none found | No | — |
| mesa-verde-national-park (meve) | DEN (via southern-colorado-from-denver) | No | src/lib/seo/corridors.ts / corridors.more.ts (gateway code; not the parks own nearest airport) |
| mount-rainier (mora) | SEA (via pacific-northwest-from-seattle) | No | src/lib/seo/corridors.ts / corridors.more.ts (gateway code; not the parks own nearest airport) |
| new-river-gorge-national-park (neri) | none found | No | — |
| north-cascades-national-park (noca) | none found | No | — |
| olympic (olym) | SEA (via pacific-northwest-from-seattle) | No | src/lib/seo/corridors.ts / corridors.more.ts (gateway code; not the parks own nearest airport) |
| petrified-forest-national-park (pefo) | none found | No | — |
| pinnacles-national-park (pinn) | none found | No | — |
| redwood-national-and-state-parks (redw) | none found | No | — |
| rocky-mountain (romo) | DEN (via colorado-rockies-from-denver) | No | src/lib/seo/corridors.ts / corridors.more.ts (gateway code; not the parks own nearest airport) |
| saguaro-national-park (sagu) | PHX (via southern-arizona-from-phoenix) | No | src/lib/seo/corridors.ts / corridors.more.ts (gateway code; not the parks own nearest airport) |
| shenandoah (shen) | IAD (via shenandoah-history-from-washington-dc) | No | src/lib/seo/corridors.ts / corridors.more.ts (gateway code; not the parks own nearest airport) |
| theodore-roosevelt-national-park (thro) | none found | No | — |
| voyageurs-national-park (voya) | none found | No | — |
| white-sands-national-park (whsa) | ABQ (via new-mexico-from-albuquerque) | No | src/lib/seo/corridors.ts / corridors.more.ts (gateway code; not the parks own nearest airport) |
| wind-cave-national-park (wica) | none found | No | — |
| wrangell-st-elias-national-park (wrst) | none found | No | — |
| yellowstone (yell) | BZN (via greater-yellowstone-from-bozeman) | No | src/lib/seo/corridors.ts / corridors.more.ts (gateway code; not the parks own nearest airport) |
| yosemite (yose) | SFO (via california-icons-from-san-francisco) | No | src/lib/seo/corridors.ts / corridors.more.ts (gateway code; not the parks own nearest airport) |
| zion (zion) | LAS (via grand-circle-from-las-vegas)<br> SLC (via utah-mighty-5-from-salt-lake-city) | No | src/lib/seo/corridors.ts / corridors.more.ts (gateway code; not the parks own nearest airport) |
