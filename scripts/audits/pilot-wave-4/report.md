# pilot-wave-4 report (2026-12-16)

22 of the 23 remaining NPS places are on the trust-pilot page rules; Gateway Arch is held.

| place | fees | camping fact | airport | access | status |
|---|---|---|---|---|---|
| biscayne-national-park | no entrance fee (NPS sentence) | NPS sentence | MIA 69 min | road | enabled |
| carlsbad-caverns-national-park | Per Person $15.00 | NPS sentence | CNM 38 min | road | enabled |
| channel-islands-national-park | no entrance fee (NPS sentence) | 6 campground name(s) | none (no drive) | ferry | enabled |
| cuyahoga-valley-national-park | no entrance fee (NPS sentence) | NPS sentence | CAK 39 min | road | enabled |
| dry-tortugas-national-park | Per Person $15.00 | NPS sentence | none (no drive) | ferry | enabled |
| gates-of-the-arctic-national-park | no entrance fee (NPS sentence) | NPS sentence | none (no drive) | fly-in | enabled |
| gateway-arch-national-park | no entrance fee (NPS sentence) | none found | STL 25 min | road | HELD: no sourced camping fact |
| glacier-bay-national-park | no entrance fee (NPS sentence) | 1 campground name(s) + NPS sentence | GST 25 min | fly-in | enabled |
| great-basin-national-park | no entrance fee (NPS sentence) | 6 campground name(s) | SLC 234 mi, no NPS time (place page only) | road | enabled |
| hawaii-volcanoes-national-park | Private Vehicle $30.00 · Motorcycle $25.00 · Per Person $15.00 | 2 campground name(s) | ITO 73 min | road | enabled |
| isle-royale-national-park | Per Person (Apr 16-Oct 31) $7.00 | NPS sentence | none (no drive) | ferry | enabled |
| katmai-national-park | no entrance fee (NPS sentence) | NPS sentence | none (no drive) | fly-in | enabled |
| kenai-fjords-national-park | no entrance fee (NPS sentence) | 1 campground name(s) + NPS sentence | ENA 174 min | road | enabled |
| lake-clark-national-park | no entrance fee (NPS sentence) | NPS sentence | none (no drive) | fly-in | enabled |
| new-river-gorge-national-park | no entrance fee (NPS sentence) | 8 campground name(s) | BKW 53 min | road | enabled |
| north-cascades-national-park | no entrance fee (NPS sentence) | 5 campground name(s) | BLI 128 min | road | enabled |
| padre-island-national-seashore | Private Vehicle $25.00 · Motorcycle $20.00 · Per Person $15.00 | 2 campground name(s) | CRP 45 min / 38 mi (NPS, place page only) | road | enabled |
| petrified-forest-national-park | Private Vehicle $25.00 · Motorcycle $20.00 · Per Person $15.00 | NPS sentence | ABQ 204 mi, no NPS time (place page only) | road | enabled |
| redwood-national-and-state-parks | no entrance fee (NPS sentence) | NPS sentence | ACV 50 min | road | enabled |
| saguaro-national-park | Private Vehicle $25.00 · Motorcycle $20.00 · Per Person $15.00 | NPS sentence | TUS 29 min | road | enabled |
| voyageurs-national-park | no entrance fee (NPS sentence) | NPS sentence | INL 57 min | road | enabled |
| white-sands-national-park | Private Vehicle $25.00 · Motorcycle $20.00 · Per Person $15.00 | NPS sentence | ELP 90 min | road | enabled |
| wrangell-st-elias-national-park | no entrance fee (NPS sentence) | 1 campground name(s) | ANC 200 mi, no NPS time (place page only) | road | enabled |

## Decisions made here

- Gate (d): a sourced `camping_statement` counts like a campground list. Gate (a): not required for boat/fly-in places; met by a `page_only` airport row.
- `page_only` rows (great-basin, petrified-forest, wrangell-st-elias, padre-island) are NOT on /airport-to-park. NPS correction on 2026-12-16 replaced the unverified CDC/GUP/GKN values and Padre Island's 85 minutes: SLC 234 mi (no NPS time), ABQ 204 mi to I-40 Exit 311 (no NPS time), ANC about 200 mi to the main visitor center (no NPS time), CRP 45 min / 38 mi to Malaquite Visitor Center. Sources are the four parks' nps.gov `planyourvisit/directions.htm` pages, stored per row in airport-park.json.
- Seven places moved to boat/fly-in in destination-access.json (basis: scripts/park-facts/WAVE4.md). Their place pages lose the car/RV blocks; family rules (fly-and-drive, rv-camping) follow the same list.
- Glacier Bay keeps its existing airport-table row (Gustavus airport to Bartlett Cove is a short road ride) but shows no car/RV rental blocks.

## Checked

- `src/test/pilotWave4.test.ts` (gate, search text limits en/de/fr, no RV/vehicle claims, quote rendering) and the full vitest suite.
- Browser, desktop 1280 and phone 390: Carlsbad Caverns (en, de), Hawaii Volcanoes, Petrified Forest, Dry Tortugas, Glacier Bay.
- Not checked: the other 17 pages one by one in a browser; official photo presence (live table); French pages in a browser.

## NPS airport corrections (2026-12-16)

- Updated the four destination records and page-only rows together: SLC/234 mi/no time, ABQ/204 mi/no time,
  ANC/about 200 mi/no time, CRP/45 min/38 mi. Airport coordinates now match the selected airports.
- `src/test/airportNpsCorrections.test.ts` pins all values, source URLs, null times and en/de/fr wording.
- Targeted tests (97) passed. Browser checks passed on all four EN and DE place pages, plus DE Padre Island
  at 390 px: corrected answer, official NPS source link and old airport/time absent; no page errors.
