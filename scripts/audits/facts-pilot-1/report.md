# facts-pilot-1: official, dated park facts for 10 US parks

**Setup**
- Branch `facts-pilot-1`, created from `origin/main` at 8d7f3373 (PR #21 merge). traveler-1 (613350b4) is an ancestor of main.
- Network: `www.nps.gov` and `www.recreation.gov` were blocked at first. They were added to the environment allowlist with your approval and checked: robots.txt returned 200 on both.

**Rules kept**
- No merge, no publish, no database writes, no AI calls, no service role key.
- No SEO output changed: titles, descriptions, canonicals, robots, sitemaps, JSON-LD, hreflang and the eligibility functions are untouched.
- No affiliate links changed.

**Results**

| Check | Result |
|---|---|
| Typecheck | 0 errors |
| Vitest | 783 passed, 4 skipped, 0 failed; seoInvariants, linkGraph, legacyRedirects, sitemap and family tests unchanged and green |
| Python suites (content-pipeline, oceania, rest-europe, i18n, airports, park-facts) | OK |
| `npm run build` | OK; prints `[park-facts] 11 parks; stale (> 180 days): none` |

JS versus main, measured on the same machine with the same script (`scripts/park-facts/js-size.mjs`, gzip level 9):

| | main 8d7f3373 | facts-pilot-1 | Change |
|---|---|---|---|
| Total client JS | 1,020,970 | 1,024,617 | **+3.6 KB** |
| Index chunk | 473,296 | 476,900 | **+3.5 KB** |

- The index grows because the fly-and-drive sections live in the index chunk and now import the small facts components.
- No park-facts text appears in any client chunk. The script checks for strings that exist only in the facts JSON: 0 hits.

---

## A. Schema and storage

**A1. Schema** (`src/lib/data/parkFacts.ts`)
- Every value is a `Fact<T> = { value, source_url, retrieved_on (ISO), extraction }`. `extraction` is one of:
  - `parsed`: taken from a CSS selector, table cell, JSON-LD field or link;
  - `verbatim`: the page's own whole sentence, never paraphrased;
  - `manual-from-source`: allowed by the schema; no current fact uses it.
- Fields:
  - **reservations[]**: name, covers, season, price (+ `price_note`), release[], where_to_book, official_url. Optional: `without_reservation`, `booking_note`, `vehicle_limit`.
  - **campgrounds[]**: name, season, reservation_system, reservation_window, rv_limit, hookups, dump_station, sites, official_url.
  - **fees**: entries (Private Vehicle / Motorcycle / Per Person, or Smokies parking tags), annual_pass, nonresident, plus the requirement and pass_note for parking tags.
  - **access[]**: road / shuttle / hours sentences.
  - **entry.statement**: the NPS sentence that says no entry reservation is needed. Added because it is the most useful "no-reservation" fact for six of the parks.
- `validateParkFacts` drops:
  - any fact without an official https source URL (nps.gov / recreation.gov), an ISO retrieval date or an extraction marker;
  - reservations that lose their name, what they cover, or their link;
  - campgrounds that have nothing but a name.
- German and French pages show the English facts, with translated labels and the note "Official facts are shown in English, as published by the park."

**A2. Storage**
- Files: `src/data/park-facts/<slug>.json`, 11 of them (one per site slug).
- Read only by `parkFacts.server.ts`; that module is imported only by `destinations.functions.ts`, a server function. A test enforces both.
- The page receives only its own park's validated facts plus a freshness decision made on the server.
- The production build contains no facts strings in client chunks.

**A3. Park-to-slug mapping and mismatches**

| Park | Slug(s) used | Not mapped |
|---|---|---|
| Acadia | `acadia` | |
| Yellowstone | `yellowstone` | `yellowstone-montana-gateway` (gateway page, not the park) |
| Grand Canyon | `grand-canyon` | |
| Yosemite | `yosemite` | `yosemite-valley` (sub-area page) |
| Zion | `zion` | |
| Glacier | `glacier` | `glacier-national-park-bc` (Canada) and other "glacier" slugs |
| Rocky Mountain | `rocky-mountain` | |
| Great Smoky Mountains | `great-smoky-mountains` **and** `great-smoky-mountains-national-park` | |
| Grand Teton | `grand-teton` | `grand-teton-region` (gateway page) |
| Arches | `arches-national-park` | |

Mismatches to note:
- **Duplicate:** the Smokies have two published place pages for the same park: `great-smoky-mountains` (region North Carolina) and `great-smoky-mountains-national-park` (region Tennessee). Both get the same facts.
- **Naming:** Arches is the only pilot slug with a `-national-park` suffix.

## B. Extraction (`scripts/park-facts/`)

**B1. `fetch.py`**
- Fetches only the URLs in `sources.json`, plus the campground links on each park's Recreation.gov gateway page (group sites, horse camps, marina slips, tent villages and cabins are filtered out).
- Respects robots.txt: Recreation.gov disallows `/api`, so the API was not used.
- Waits 3 s between nps.gov requests and 10 s between recreation.gov requests (its crawl delay).
- User-Agent: `WildParkRoutes-ParkFacts/1.0 (read-only official facts check; …)`.
- Caches raw responses in `scripts/park-facts/cache/` (gitignored); an interrupted run resumes from the cache.
- This run: **108 official pages used, all HTTP 200** — 34 nps.gov pages, 10 recreation.gov gateway pages and 64 recreation.gov campground listings.

**B2. `extract.py` rules**
- **Fees:** the standard NPS fees component (`.FeesPassesFeesItem` / `__HeaderText` / `__Cost` / `__Description`, `.FeesPassesPassesItem`) — identical on every park fees page.
- **Smokies:** the `Daily - $5` parking-tag lines.
- **Reservations:** per-park explicit rules:
  - Acadia: the fees page's reservation component + vehicle_reservations.htm sentences;
  - Rocky Mountain: the timed-entry page and its release table;
  - Zion: Angels Landing seasonal lottery table + day-before lottery;
  - Arches: Fiery Furnace permit.
- **Entry statements:** one anchored sentence pattern per park.
- **Campgrounds (shared rules):**
  - Recreation.gov JSON-LD `Campground`: an `Offer` means a Recreation.gov reservation; the `Dump Station` amenity means a dump station.
  - The campsite list gives the number of listed sites and the electric-site count.
  - Sentence rules for:
    - the booking window — needs a stated time span and is never about group sites, cancellation or check-out;
    - the RV length — needs a limit verb plus an RV word plus the sites, and is never a road or parking-area sentence;
    - the season — an "is open / opens / Season Dates" statement, never a recommendation or a store opening.
  - A sentence that names another campground of the same park is ignored.
- **Campgrounds (park tables):**
  - Acadia: "Open & Close Dates", Campgrounds (2026) rows;
  - Yellowstone: table with icon columns mapped by their image alt text, 2027 dates, max length plus footnotes;
  - Grand Teton: Type / Amenities table;
  - Yosemite: campground grid (open dates, RV/trailer length, "months ahead").
- **Outdated statements:** a season that names a year earlier than the retrieval year is left out. Example: the Blackwoods page still says "May 2 through Oct 20, 2025".
- **Access:** anchored verbatim sentences per park; Acadia's road dates are parsed from the hours table.

**B3. Snapshot and diff**
- `snapshot.json` stores a raw-HTML sha256 and a content sha256 (extracted text) per source page.
- `diff.py` lists pages whose content changed since the committed snapshot, and every fact value that changed against git HEAD.

**B4. Coverage per park**

| Park | Reservations (fields) | Entry statement | Fees (+ annual pass) | Campgrounds (fields filled) | Access lines | Gaps | Pages |
|---|---|---|---|---|---|---|---|
| Acadia | 1 (7/7) | — | 3 + yes | 4 (30/36) | 2 | 5 | 9 |
| Yellowstone | 0 | yes | 3 + yes | 10 (82/90) | 2 | 4 | 15 |
| Grand Canyon | 0 | yes | 3 + yes | 3 (18/27) | 2 | 8 | 7 |
| Yosemite | 0 | yes ("no timed reservation system in 2026") | 3 + yes | 13 (84/117) | 2 | 21 | 18 |
| Zion | 1 Angels Landing (6/7) | yes | 3 + yes | 3 (19/27) | 2 | 7 | 8 |
| Glacier | 0 | yes ("Vehicle reservations will not be required in 2026.") | 3 + yes | 8 (55/72) | 1 | 16 | 12 |
| Rocky Mountain | 2 timed entry (14/14) | — | 6 (1-day and 7-day) + yes | 5 (35/45) | 1 | 8 | 9 |
| Great Smoky Mountains | 0 | — | 3 parking tags + requirement | 10 (58/90) | 2 | 28 | 13 |
| Grand Teton | 0 | yes | 3 + yes | 7 (47/63) | 2 | 14 | 12 |
| Arches | 1 Fiery Furnace (6/7) | — | 3 + yes | 1 (5/9) | 2 | 4 | 5 |

- "Pages" counts pages per park; the totals overlap.
- Campground field fill rate over the 64 campgrounds:

  | Field | Filled |
  |---|---|
  | sites | 64 |
  | hookups | 64 |
  | reservation system | 51 |
  | booking window | 39 |
  | RV limit | 33 |
  | season | 27 |
  | dump station | 27 |

- Every empty field is listed in `scripts/park-facts/gaps.md` (115 entries).

## C. Rendering

**C1. no-reservation** (where reservations or an entry statement exist)
- A "Reservation facts" section (`#reservation-facts`) shows:
  - the entry statement;
  - a table with columns "What needs a reservation", "When", "Price", "Release timing" and "Where to book" (+ "Official page" link);
  - the "without a reservation" sentence where the NPS states one (e.g. Rocky Mountain: before 9 a.m. or after 2 p.m.).
- It replaces the generic "How to still get in" cards and the stored "What needs booking" panel ("…check the official NPS vehicle reservation page…").
- Parks without facts keep their current content.

**C2. rv-camping**
- A "Campgrounds" table: campground (link to its Recreation.gov listing, listed site count), season, reservation system and window, RV size limit, hookups / dump station.
- Where facts exist, the stored "Campground reservations" panel is not shown, so no non-campground text sits under a campground heading.
- A non-campground reservation (Cadillac Summit Road) stays a one-liner linking to `/no-reservation/<slug>#reservation-facts`.

**C3. One-liners**
- **fly-and-drive** ("Before you land"), **itinerary**, **things-to-do**: "Reservation needed: Cadillac Summit Road Vehicle Reservations: Required to drive Cadillac Summit Road" + "See reservation facts". The link comes from `noReservationFamily(dest)`; where that page is not linkable, it goes to the official page.
- **things-to-do** adds "Entrance fees: Private Vehicle $35.00 · Motorcycle $30.00 · Per Person $20.00 · Park annual pass $70.00".
- **best-time** adds "Seasonal roads and shuttles:" with the NPS sentences.

**C4. Source line**
- Every block ends with "Source: nps.gov / recreation.gov, checked Nov 30, 2026" and one link per official host.
- No block renders without facts, and there are no empty cards. Empty cells show "—"; a row always has at least one fact.

**C5. Freshness**
- When the oldest shown fact is more than 180 days old, the line reads "last checked <date>, confirm on the official page".
- `npm run build` prints the stale parks (`scripts/park-facts/stale-report.mjs`; it never fails the build). Today: none.

**C6. FAQ answers and JSON-LD**
- Unchanged. A test compares the head tags, JSON-LD and FAQ text of all six Acadia families with and without facts: identical.
- Possible contradictions or outdated statements in the stored FAQ answers (live pages, read-only, 2026-11-30), not changed:
  1. **Arches** (no-reservation and rv-camping FAQ): "Arches National Park frequently utilizes a timed entry reservation system for vehicle access during peak months…".
     - The 2026 NPS pages fetched (permits & reservations, hours, fees) list only campground and Fiery Furnace reservations, and advise entering before 8 am or after 3 pm.
     - No timed-entry statement was found. The FAQ is likely outdated.
  2. **Grand Teton** FAQ: "popular trailheads like Jenny Lake and developed campgrounds, which require booking months in advance". The NPS says entrance reservations are not offered; trailheads are not booked. This holds only for the campgrounds.
  3. **RV FAQ "Do campgrounds near … need reservations?"** answers with the entry/summit note on every pilot park (e.g. Acadia's answer is about the Cadillac summit road). This is not a contradiction, but it does not answer the question. The campground facts now on the page do.

## D. Tests and verification

**D1. New tests**
- `src/lib/data/parkFacts.test.ts` (10 tests):
  - schema and storage, including the slug map against `destination-geo.json`;
  - "no fact without source URL and retrieval date";
  - the stale rule at 180 / 181 days and the oldest-date rule;
  - no client leakage (import graph).
- `src/test/traveler/parkFactsPages.test.ts` (11 tests), rendering Acadia pages with and without facts:
  - C1–C5;
  - a stale render;
  - German no-reservation and rv-camping pages, plus the French block;
  - head / JSON-LD / FAQ unchanged;
  - partner coverage not decreased.
- `scripts/park-facts/test_park_facts.py` (9 tests): block parsing, verbatim/unique sentences, table rows, fees selectors, gateway filter, outdated year, Recreation.gov listing rules.

**D2. Acadia snapshot (exact values)**
- Cadillac Summit Road:
  - season "Vehicle reservations are required for Cadillac Summit Road from Wed May 20 through Sun Oct 25, 2026." (verbatim, vehicle_reservations.htm);
  - price "$6.00" (parsed, fees.htm) — "Vehicle reservations are per vehicle, not per person.";
  - release: 30 % at 10 am (ET) 90 days ahead, 70 % at 10 am (ET) two days ahead (verbatim);
  - book at recreation.gov/timed-entry/400000;
  - "They are not available for purchase at the park.";
  - vehicle limit: vehicles over 21 feet are prohibited.
- Campgrounds:

  | Campground | Season | Sites | Notes |
  |---|---|---|---|
  | Blackwoods | May 1 to Oct 19 @ 10 am (2026) | 281 listed | no electric, dump station, 90 % released six months ahead |
  | Duck Harbor | June 17 to Oct 5 (2026) | 5 | |
  | Seawall | May 20 to Oct 12 @ 10 am (2026) | 178 | "some sites can accommodate RVs up to 35 ft." |
  | Schoodic Woods | May 20 to Oct 12 @ 10 am (2026) | 90 | 79 of 90 electric |

**D3.** See the results table at the top.

**D4. Screenshots** (in `screens/`)
- `acadia-<no-res|rv|fly-drive|itinerary|things-to-do>-<1440|390>-<before|after>-{fold,full}.jpg`.
  - "Before" is rendered by main's own build and test harness (git worktree of 8d7f3373).
  - "After" is this branch with the facts.
  - Both use the same captured live loader data and each build's CSS.
- `blocks/` holds element crops of each new block at 1440 and 390 px. There is no horizontal page overflow at 390 px; the tables stack into labelled rows on phones.

## E. Scale plan (not extended)

**E1. Effort for the next 40 parks**
- **About 70 % is automated already:**
  - fees: one selector set, works on every NPS fees page, so 0 work per park;
  - campgrounds from the Recreation.gov gateway: shared rules;
  - snapshot/diff and freshness.
- **Per park, about 30–60 min of manual rule work:**
  - pick the reservation/timed-entry/permit page(s);
  - write 3–8 anchored sentence patterns (season, release, price, without-reservation);
  - map the park's own campground table if it has one;
  - check gaps.md and spot-check the rendered rows.
- **Total:** about 25–40 hours for 40 parks, plus about 1.5 h unattended fetching (10 s Recreation.gov crawl delay × ~300 listings).
- **Refresh:** monthly `fetch.py --refresh` + `extract.py` + `diff.py`; review only the changed facts.

**Hardest fields**
- **Campground season**: 27/64. Recreation.gov listings rarely state it. NPS pages are dynamic (Glacier, Smokies) or carry last year's dates.
- **Dump station and RV length**: free text, often hedged ("most sites…"). The rules accept only explicit limit sentences.
- **Release timing**: every park words it differently (percentages, monthly tables, lotteries), so it needs a park-specific rule.
- **Dynamic NPS widgets**: Glacier's campground list, campground amenity panels and road-status maps load from the NPS API (developer.nps.gov needs a key), so they are not in the HTML.

**Systems other than recreation.gov**
- **Yellowstone lodging**: Yellowstone National Park Lodges (Xanterra).
  - The NPS page says "Beginning with the 2027 summer camping season, all campground reservations will be handled through Recreation.gov".
  - Group campsites still go through the Lodges.
- **Grand Teton**: Colter Bay RV Park, Headwaters and the Tent Village are concessioner-run; their listings are on Recreation.gov now.
- **Smokies**: parking tags are sold through recreation.gov (daily/weekly) and Smokies Life (annual).
- **Fiery Furnace and Angels Landing**: recreation.gov permits and lotteries, not timed entry.
- **Likely in the next 40 parks**: concessioner lodging systems (e.g. Xanterra, Aramark), state reservation systems for nearby campgrounds, and park-specific lotteries.

**E2. AGENTS.md**
- Two rules added:
  - storage, sources and validation;
  - rendering, freshness, refresh process, and how to add a park.

## Decisions (defaults applied)

1. **Smokies duplicate place pages**: both slugs get the same facts. Default: keep both; merging the pages is an SEO decision outside this pilot.
2. **Stored text where facts exist**: the "What needs booking" panel (no-reservation) and the "Campground reservations" panel (rv-camping) are hidden because the sourced facts cover them. The FAQ answers that repeat them stay (SEO output).
3. **Campground counts** are shown as "N sites listed on Recreation.gov", the count of the listing, not the park's official total.
4. **Not in the pilot source list**: Yosemite Half Dome permits and Glacier Logan Pass shuttle tickets. Both have official pages, but these sources were not included. Adding each is one source entry plus one rule set, following "add a park" in AGENTS.md.

## Limitations

- Facts are as of 2026-11-30. The NPS often publishes next season's dates later; for example, Rocky Mountain's 2027 campground dates are "TBD: Check back in mid-November".
- Verbatim sentences keep the park's own wording, including the occasional typo or hedge.
- Live rendering on the deployed site was not checked: there was no deploy, and the screenshots use fixtures.
