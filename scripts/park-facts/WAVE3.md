wave3 data pack (11 parks). Generated 2026-12-15 with the repo's scripts/park-facts pipeline (fetch.py + extract.py, no AI, read-only nps.gov / recreation.gov, robots.txt respected).

Parks (all pass gate (c)+(d)):
 paid entrance: black-canyon-of-the-gunnison, great-sand-dunes-national-park, guadalupe-mountains-national-park (per-person fee only, no vehicle fee), indiana-dunes-national-park, lassen-volcanic-national-park (seasonal fees), pinnacles-national-park, theodore-roosevelt-national-park
 NO ENTRANCE FEE (new fact): congaree-national-park, hot-springs-national-park, mammoth-cave-national-park, wind-cave-national-park

NEW SCHEMA FACT (needs TypeScript support): fees.no_entrance_pass = Fact<string> (verbatim NPS sentence, "An entrance pass is not required to access X."). For these 4 parks fees.entries is [] and fees.official_url is set. validateParkFacts, the pilot gate (c), the fee line, the trip budget card, the FAQ and the title/description must treat it as "No entrance fee" (never as missing data, never "$0" and never the words "entrance fees" in the description).

extract.py changes: (1) seasonal fee titles "(Apr 16-Nov 30)" accepted (already in main); (2) no_entrance_pass sentence for free parks.
common.py change: CAMPGROUND_EXCLUDE also drops "shelter|playground|maple springs" (New River Gorge listed picnic shelters; Maple Springs at Mammoth Cave is a group/horse area).
sources.json: +21 parks. coverage.json / gaps.md / snapshot.json: regenerated, only new keys vs main.

NOT delivered (still failing): biscayne, north-cascades (campgrounds but fee page has no free-entry sentence), new-river-gorge (no real campground on the recreation.gov gateway), saguaro, white-sands (fees but no campground), cuyahoga, glacier-bay, kenai-fjords, voyageurs, redwood, gateway-arch (no campground), plus dena, ever, havo, meve, carlsbad.
Known cosmetic: rec.gov names like "Black Canyon Of The Gunnison North Rim Campground" and "Cottonwood Campground (ND)" - displayCampgroundName already strips the "(ND)"; the capitalization is as published.
