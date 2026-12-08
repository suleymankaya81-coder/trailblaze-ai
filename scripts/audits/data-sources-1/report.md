# Official data sources: audit 1 (2026-12-08)

Read-only. Nothing on the site or in the database was changed. Built by `build.py`
(1 request per second, User-Agent `WPR-data-audit`); keys were read from the project
secrets and never printed or stored. Supersedes the blocked `data-sources-0` attempt.

## Reachability

| Source | Result | Records read |
|---|---|---|
| NPS API (US) | 200, key works, 1,000 requests/hour | 475 parks, alerts |
| NZ DOC API | 200, key works | 321 campsites, 943 huts, 1,460 tracks, 342 alerts |
| Parks Canada GIS layers | 200, no key | 53 places, 1,475 facilities, 3,136 trail sections |
| Natural England | 200, no key | 10 national parks (England only) |
| CAPAD 2024 Terrestrial (AU) | 200, no key | 14,492 rows, 11,207 distinct areas |
| EEA NatDA/CDDA (Europe) | 503 on all three hosts | none |

## Coverage of the 3,231 published places (`coverage.csv`)

| Country | Places | Exact name match | Partial | No match | Not checked |
|---|---|---|---|---|---|
| US | 500 | 101 | 21 | 378 | 0 |
| Canada | 144 | 44 | 1 | 99 | 0 |
| Australia | 162 | 155 | 3 | 4 | 0 |
| UK | 144 | 10 | 0 | 45 (England) | 89 (Wales, Scotland, NI) |
| New Zealand | 55 | 54 have DOC campsites, huts or tracks within 25 km | | 1 | 0 |
| Rest of Europe | 2,226 | | | | 2,226 (EEA down) |

"No match" is expected for towns, lakes, state and provincial parks: these sources list
only federally managed units. Partial matches are name overlaps within 60 km and need a
human look before use (e.g. "Montgomery" → Selma to Montgomery National Historic Trail).

## Places we label "national park" (653) (`classification_preview.csv`)

| Verdict | Count |
|---|---|
| CONFIRMED by the official source | 271 |
| NO_OFFICIAL_MATCH | 18 |
| DIFFERENT_DESIGNATION | 3 |
| NOT_VERIFIABLE (NZ: API has no designations) | 10 |
| NOT_CHECKED (EEA down, or Wales/Scotland) | 351 |

Findings to review:

- Canada, 12 Quebec parks (Bic, Grands-Jardins, Hautes-Gorges, Île-Bonaventure, Îles-de-Boucherville,
  Jacques-Cartier, Mont-Mégantic, Mont-Orford, Mont-Saint-Bruno, Mont-Tremblant, Oka, and the
  Saguenay–St. Lawrence Marine Park) are not in the Parks Canada list. Quebec calls its
  provincial parks "parc national"; they are not federal national parks.
- Canada: Gulf Islands and Mealy Mountains National Park Reserves and Pingo Canadian Landmark found no
  record in the 53-place layer; check by hand before changing anything.
- Canada: Fathom Five is officially a National Marine Conservation Area.
- US: Padre Island is a National Seashore; Redwood is "National and State Parks" (a real national park, label differs).
- Australia: Adelaide International Bird Sanctuary, Glenthorne and Twelve Apostles Marine found no
  CAPAD terrestrial record under these names (name spelling or marine layer).

## Limits of this audit

- Licence and attribution wording was verified only for CAPAD (CC BY) and, at dataset level, for Parks Canada
  (Open Government Licence - Canada). NPS, DOC and Natural England terms still have to be read before any of
  their text or photos is shown.
- Matching is by name plus distance, not by boundary polygons.
- DOC alerts are per region, so they cannot be tied to one place without further work.
- Europe (351 of the 653 "national park" places) waits for the EEA services to return.

## Proposed record shape (not built)

Every stored official record carries: source id, source URL, retrieved-at time, licence, attribution text.
Alerts additionally carry an expiry 24 h after retrieval and are shown verbatim.
