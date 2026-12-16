wave4 data pack (22 parks written, 1 held). Generated 2026-12-16 by scripts/park-facts/wave4.py (fetch.py cache,
read-only nps.gov, robots.txt respected, no AI, no recreation.gov pages). extract.py main() was NOT run: it rewrites
every park and needs every page in the cache; wave4.py writes only the new files and leaves coverage.json,
snapshot.json and gaps.md untouched (its own per-park result is wave4-report.json).

Fees: extract.py fees(). Three parks word free entry differently from the standard sentence; the exact sentence
is stored only because it is on the fees page verbatim: bisc, noca, wrst.

Campgrounds: names exactly as printed on the park's NPS camping page (name + official_url, no sites/season).
NEW SCHEMA FACT camping_statement = Fact<string>: the park's own sentence where there is no campground to drive
to, or none at all. Shown as a quote ("NPS states: ..."), never reworded; accepted by pilot gate (d).

Held back (no file written): gateway-arch-national-park -- its fetched pages (fees, basicinfo, index) say nothing
about camping, so there is no sourced camping fact.

Access basis for destination-access.json (verbatim, each park's planyourvisit/directions.htm, 2026-12-16):
 chis  "Islands can only be reached by boat."                                                     -> ferry
 drto  "There are no roads to the park." / "Visitors can only reach Dry Tortugas by boat or seaplane." -> ferry
 isro  "Isle Royale is an island in Lake Superior." (ferries/seaplane listed on the page)            -> ferry
 gaar  "... no roads or trails into the park lands, so visitors must fly or hike into the park."     -> fly-in
 katm  "Like many areas in Alaska, Katmai is almost exclusively accessed by plane or boat."          -> fly-in
 lacl  "Like many areas in Alaska, Lake Clark is not on the road system ..."                         -> fly-in
 glba  "... lies west of Juneau, AK and can only be reached by plane or boat."                       -> fly-in
The database column says "road" for all seven; the reviewed list wins (destinationAccess.ts).
