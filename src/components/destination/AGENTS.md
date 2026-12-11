- Country exploration uses CountryExplorationMap and lazy browser-only CountryMapCanvas on English/German/French country directories, with published coordinates and shared countryMapLinks. Why: one map per country without runtime routing or inferred access permission.

- Destination views use stored content only; never call live AI enrichment on page load, and keep its former endpoint disabled. Why: visitors and crawlers must not trigger paid inference.

- Place-page "trust" rules (sourced fees/campgrounds/in-park lodging from park-facts, no unsourced budget or scores, cost box without totals, core-route plan title, Harvest Hosts as membership) apply only to `PLACE_TRUST_PILOT` (`src/lib/data/placePilot.ts`); roll out by extending that list. Why: owner approves one page before the rules reach others.
