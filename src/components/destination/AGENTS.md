- Country exploration uses CountryExplorationMap and lazy browser-only CountryMapCanvas on English/German/French country directories, with published coordinates and shared countryMapLinks. Why: one map per country without runtime routing or inferred access permission.

- Destination views use stored content only; never call live AI enrichment on page load, and keep its former endpoint disabled. Why: visitors and crawlers must not trigger paid inference.

- Place-page "trust" rules (sourced fees/campgrounds/in-park lodging from park-facts, no unsourced budget or scores, cost box without totals, core-route plan title, Harvest Hosts as membership) apply only to `PLACE_TRUST_PILOT` (`src/lib/data/placePilot.ts`); roll out by extending that list. Why: owner approves one page before the rules reach others.

- Trust-pilot pages are vehicle-first: the top block is the two-option car/SUV vs RV card only (no tour card, tours stay in the tours section), no gear block or gear booking step, no Harvest Hosts/Campspot/RoverPass cards in the stays section (their links stay under the map), three largest campgrounds first with the rest in `<details>`, photos in one sideways strip, and reviewed search text from `pilotSearchText`. Why: owner decision 2026-12-11 — car and RV rental is the site's purpose; repeated partners and gear diluted it.
