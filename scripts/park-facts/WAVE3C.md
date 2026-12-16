wave3c data pack (3 parks). Generated 2026-12-15, campgrounds from NPS camping pages for 3 parks that have
no Recreation.gov campgrounds (listed as "NOT delivered" in WAVE3.md: dena, ever, meve).

Each campground = {id "nps-...", name (verbatim heading on the NPS page), official_url (that NPS page)};
extraction "verbatim", retrieved_on 2026-12-15. No sites/season/hookups (not parsed -- these are plain NPS
text pages, not Recreation.gov listings with structured JSON-LD).

 denali-national-park: 6 campgrounds (nps.gov/dena/planyourvisit/campgrounds.htm) -- fees: person-only
   entrance fee (no vehicle fee)
 everglades-national-park: 2 (Flamingo, Long Pine Key; nps.gov/ever/planyourvisit/camping.htm)
 mesa-verde-national-park: 1 (Morefield; nps.gov/meve/planyourvisit/camping.htm)

Other fields of the 3 files (fees, access, reservations, sources) are the extractor output of 2026-12-13,
unchanged by this pack.

These are NOT Recreation.gov campgrounds: the "Campgrounds listed on Recreation.gov" heading must not be
used for them -- see park-facts-wave3c/report.md for the source-aware labelling this required.

No src/data/park-facts/{denali,everglades,mesa-verde}-national-park.json file existed in the repo before
this pack (the three parks were only ever source-pack candidates, never delivered -- see WAVE3.md). The
pack's three files were therefore the first JSON for these slugs, not a replacement of an existing file.
