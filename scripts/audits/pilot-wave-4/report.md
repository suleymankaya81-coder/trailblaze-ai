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
| great-basin-national-park | no entrance fee (NPS sentence) | 6 campground name(s) | CDC 181 min (place page only) | road | enabled |
| hawaii-volcanoes-national-park | Private Vehicle $30.00 · Motorcycle $25.00 · Per Person $15.00 | 2 campground name(s) | ITO 73 min | road | enabled |
| isle-royale-national-park | Per Person (Apr 16-Oct 31) $7.00 | NPS sentence | none (no drive) | ferry | enabled |
| katmai-national-park | no entrance fee (NPS sentence) | NPS sentence | none (no drive) | fly-in | enabled |
| kenai-fjords-national-park | no entrance fee (NPS sentence) | 1 campground name(s) + NPS sentence | ENA 174 min | road | enabled |
| lake-clark-national-park | no entrance fee (NPS sentence) | NPS sentence | none (no drive) | fly-in | enabled |
| new-river-gorge-national-park | no entrance fee (NPS sentence) | 8 campground name(s) | BKW 53 min | road | enabled |
| north-cascades-national-park | no entrance fee (NPS sentence) | 5 campground name(s) | BLI 128 min | road | enabled |
| padre-island-national-seashore | Private Vehicle $25.00 · Motorcycle $20.00 · Per Person $15.00 | 2 campground name(s) | CRP 85 min (place page only) | road | enabled |
| petrified-forest-national-park | Private Vehicle $25.00 · Motorcycle $20.00 · Per Person $15.00 | NPS sentence | GUP 81 min (place page only) | road | enabled |
| redwood-national-and-state-parks | no entrance fee (NPS sentence) | NPS sentence | ACV 50 min | road | enabled |
| saguaro-national-park | Private Vehicle $25.00 · Motorcycle $20.00 · Per Person $15.00 | NPS sentence | TUS 29 min | road | enabled |
| voyageurs-national-park | no entrance fee (NPS sentence) | NPS sentence | INL 57 min | road | enabled |
| white-sands-national-park | Private Vehicle $25.00 · Motorcycle $20.00 · Per Person $15.00 | NPS sentence | ELP 90 min | road | enabled |
| wrangell-st-elias-national-park | no entrance fee (NPS sentence) | 1 campground name(s) | GKN 239 min (place page only) | road | enabled |

## Decisions made here

- Gate (d): a sourced `camping_statement` counts like a campground list. Gate (a): not required for boat/fly-in places; met by a `page_only` airport row.
- `page_only` rows (great-basin, petrified-forest, wrangell-st-elias, padre-island) are the site database's own airport and drive minutes. They are NOT on /airport-to-park. Owner review still open: GUP (Gallup) and GKN (Gulkana) are flagged scheduled in airports-scheduled.json but were held by the earlier task for review.
- Seven places moved to boat/fly-in in destination-access.json (basis: scripts/park-facts/WAVE4.md). Their place pages lose the car/RV blocks; family rules (fly-and-drive, rv-camping) follow the same list.
- Glacier Bay keeps its existing airport-table row (Gustavus airport to Bartlett Cove is a short road ride) but shows no car/RV rental blocks.

## Checked

- `src/test/pilotWave4.test.ts` (gate, search text limits en/de/fr, no RV/vehicle claims, quote rendering) and the full vitest suite.
- Browser, desktop 1280 and phone 390: Carlsbad Caverns (en, de), Hawaii Volcanoes, Petrified Forest, Dry Tortugas, Glacier Bay.
- Not checked: the other 17 pages one by one in a browser; official photo presence (live table); French pages in a browser.
