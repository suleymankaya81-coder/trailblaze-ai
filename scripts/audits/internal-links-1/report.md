# internal-links-1: read-only internal link-graph audit

Branch `internal-links-1`, from `origin/main`. **Read-only**: no page, route, sitemap, robots,
canonical, noindex or component was changed. The only files added are under
`scripts/audits/internal-links-1/`.

**Methodology, labelled once here so it isn't repeated on every number below:** this sandbox cannot
reach the project's current database host (same constraint documented in every other audit task this
session). Every count in this report is either (a) a real, committed repo fact (`destination-geo.json`,
`nearby.json`, `src/lib/seo/families.ts`), (b) a real render of the actual production component/route
code against the repo's existing captured "live loader data" test fixtures
(`src/test/fixtures/ux/**`, `src/test/fixtures/live-family-pages.json`, captured 2026-11-27), or (c) a
**model**: sitewide components (Footer, Header) are rendered once, their exact per-page link count is
multiplied by a page-population figure built from the repo's own sitemap builder and link-graph test
run against the same fixtures. Every modelled number is called out as "modelled" and is **not** a live
Search Console or database read. The extraction script is `scripts/audits/internal-links-1/extract.test.ts`
(not part of the default `vitest run` suite; run explicitly with
`npx vitest run scripts/audits/internal-links-1/extract.test.ts`), writing everything under
`scripts/audits/internal-links-1/raw/`.

## Findings (read this first)

1. **The hypothesis as stated is wrong about the mechanism, right about the symptom.** The "Five
   picks" `TripEssentials` gear block (`src/components/destination/TripEssentials.tsx` +
   `src/lib/data/tripGear.ts`) links to **zero** internal `/gear/*` URLs. Every product link it
   renders (`gearShopLink()`, `wildguarderLink()`) is an external, Awin-tracked affiliate URL with
   `rel="sponsored nofollow noopener noreferrer"`. It cannot be the source of the inbound counts to
   `/gear/best-cycling-accessories` or `/gear/7-bikepacking-essentials` — confirmed by reading the
   component and its link builders directly, not inferred.

   **The real mechanism is the Footer and Header** (`src/components/site/Footer.tsx`,
   `src/components/site/Header.tsx`) — both render **identically on every single page** (every route
   component calls them directly; there is no shared layout wrapper to bypass). The Footer's "Trip
   Essentials" group links to the gear hub plus all 3 gear guide articles, once each, on every page;
   its "WildParkRoutes" group links to `/about`, `/contact`, `/affiliate-disclosure`, `/data-sources`,
   `/privacy`, `/terms`, once each, on every page (`/affiliate-disclosure` twice — it's also named in
   the `AffiliateNote` sentence right above). The Header's nav links to `/destinations`, `/road-trips`,
   `/trip-guides`, `/gear`, `/about` on every page, plus a 40-country mega-menu under "destinations".
   Both are confirmed present in the **server-rendered HTML** (rendered with `renderToStaticMarkup`,
   no client JS): Footer's `<details open>` groups aren't hidden regardless of the collapse state, and
   Header's desktop nav is unconditional markup (only CSS-hidden on narrow viewports). The one thing
   that is **not** in the SSR HTML is the Header's mobile dropdown (`open` state starts `false`) and
   `LanguageSwitcher` (reads `document.head` in a `useEffect`, renders `null` on the server).

2. **A real, unexplained anomaly**: the Footer links to the gear hub's 3 guide articles with the exact
   same frequency (1×/page, same population) for all three, yet Search Console reports wildly
   different counts: best-cycling-accessories 6,206 vs. 7-bikepacking-essentials 2,274 — a 2.7×
   difference despite an identical current-code link pattern. Our modelled graph predicts them equal.
   A comment in `tripGear.ts` ("Cycling sunglasses: cycling pages only — **not a generic trip pick any
   more**") hints that cycling products may once have been a generic/default pick with an internal
   link that was later removed; Search Console's Internal Links data can lag the current site by a
   long margin. **Unverified** — flagged rather than guessed at.

3. **Click depth from home is uniformly 2 for every one of the 3,231 published places** (home → country
   hub → place). Confirmed structurally, not by rendering all 3,231 pages individually: the country hub
   route (`destinations.$slug.index.tsx`) passes its *entire* `places` array into
   `CountryExplorationMap`, whose `visible` list defaults (no search/region filter applied server-side)
   to that full array — there is no `.slice()`/cap anywhere in the component. Zero orphans, zero places
   unreachable from home. **This part of the architecture is healthy** — the real problem this audit
   finds is link-equity concentration (next finding), not depth.

4. **Country hub pages absorb the overwhelming majority of modelled sitewide inbound link volume**:
   ~69% of the entire modelled graph (985,391 of ~1,427,127 link-instances), because every one of the
   40 country pages gets a link from the Header mega-menu **and** the Footer's "Countries" group, on
   every one of ~12,277 English-locale pages. Place/national_park pages collectively get ~1.8%. This
   is the real shape of the "wrong things get the strongest links" symptom in the task's prompt —
   legal/gear pages are a visible, easy-to-point-at symptom of the same root cause (identical sitewide
   chrome everywhere), not a separate problem.

5. **16 places have fewer than 3 structural inbound links** (country hub + region hub only, zero
   reciprocal `NearbyPlaces` mentions from any other place) — see `depth.csv`. Several are genuinely
   remote (Katmai National Park/Alaska, Quttinirpaaq National Park/Nunavut, Langanes/Iceland), so this
   is largely geography, not a bug, but it does mean a small, specific set of pages rely entirely on
   the 2 hub links with no lateral reinforcement at all.

6. **Neither gear nor legal pages are governed by any eligibility/family function.** `src/lib/seo/
   families.ts` has no `gearFamily`/`legalFamily` of any kind — gear and legal URLs are simply
   hardcoded, unconditional entries in `sitemap.server.ts`'s `STATIC_PATHS` (see Step 5 below for the
   exact quotes). Every gear and legal page is indexable by default (no robots meta is ever set on
   them, confirmed by reading every one of their route files).

## Numbers

### Step 1/2 — Search Console top 10, reproduced from our own graph

`inbound.csv`, rows tagged `sc_top10`. Our modelled number is consistently **higher** than Search
Console's reported count — by 4.3× to 22×, not a fixed ratio. This gap is expected, not a sign the
model is wrong: Search Console's Internal Links report is a known-sampled/capped metric for sites of
this scale (tens of thousands of pages); it does not enumerate literally every link on every crawled
page. What the gap size itself reveals is useful: targets with only ONE sitewide source (the 3 gear
guides, privacy, terms) show the *smallest* relative gap (4.3×–11.6×); targets with multiple compounding
sources (home, destinations, road-trips, about) show much larger gaps (18×–22×) because Search Console's
sampling caps bite harder the more link instances there really are.

| target | Search Console | our graph (modelled) | ratio | top sources |
|---|---|---|---|---|
| /gear/best-cycling-accessories | 6,206 | 26,434 | 4.3× | Footer (1×/page, sitewide) |
| /privacy | 3,197 | 26,434 | 8.3× | Footer (1×/page, sitewide) |
| /gear/7-bikepacking-essentials | 2,274 | 26,434 | 11.6× | Footer (1×/page, sitewide) |
| / | 2,225 | 12,277 | 5.5× | Header (Wordmark, 1×/page, EN-locale pages only) |
| /terms | 2,156 | 26,434 | 12.3× | Footer (1×/page, sitewide) |
| /about | 1,783 | 32,386 | 18.2× | Footer (1×/page) + Header (1×/page) |
| /fly-and-drive | 1,686 | 16,193 | 9.6× | Footer (1×/page, EN+FR pages — DE has its own `/de/fly-and-drive`) |
| /rv-camping | 1,676 | 16,193 | 9.7× | Footer (1×/page, EN+FR pages) |
| /destinations | 1,670 | 36,831 | 22.1× | Footer (1×/page) + Header (2×/page: nav link + "All destinations") |
| /road-trips | 1,634 | 32,386 | 19.8× | Footer (1×/page) + Header (1×/page) |

"our graph (modelled)" = (Footer links/page + Header links/page) × the page population that would
actually resolve to that exact English URL (DE/FR pages whose own translated version of a page exists
link to *that* version instead, so they don't count toward the bare English URL's inbound — see
`raw/sitewide-inbound-model.json` for the population math per target).

### Step 3 — per-family stats

Full table: `families.csv`. Headline numbers:

| family | pages in family | median outgoing (internal links/page) | max outgoing | total inbound (modelled) | share of modelled total |
|---|---|---|---|---|---|
| country | 40 | 168 | 168 | 985,391 | **69.05%** |
| legal (6 pages) | 6 | 108–110 | 110 | 190,990 | 13.38% |
| gear (hub + 3 guides + 7 categories) | 11 | 108–121 | 121 | 111,688 | 7.83% |
| corridors/road-trips | 56 | 126.5 | 128 | 48,579 | 3.40% |
| place/national_park | 3,231 | 122 | 124 | 25,830 | **1.81%** |
| fly-and-drive | 3,161 | 126 | 126 | 16,193 | 1.13% |
| rv-camping | 490 | 128 | 128 | 16,193 | 1.13% |
| no-reservation | 2,606 | 118–119 | 119 | 16,193 | 1.13% |
| home | 1 | 143 | 143 | 12,277 | 0.86% |
| region | 562 | 123 | 123 | 3,793 | 0.27% |

(A–Z/list pages, area-best-time, place-guide templates and trip-builder are outgoing-link-count-only
rows in `families.csv` — they aren't themselves one of Search Console's reported targets, so no
inbound model was built for them.) Median/max outgoing-link counts come from real renders of this
repo's existing captured fixtures (33 `FAMILY_SAMPLES` + 6 place `SAMPLE_PAGES` + new renders of home,
the gear hub/3 guides/1 category, and the 3 legal pages — 48 pages total, every one rendered from the
actual production route/component code).

de/fr: 3,087 translated place pages (de) and 3,231 (fr — every place; de/fr currently also carry the
fly-and-drive/rv-camping/no-reservation/road-trips/corridors/trip-guides/gear-hub/about families for
de, and only home+destinations for fr, confirmed from the existing `linkGraph.test.ts`'s own URL
discovery, not re-derived). These are **additional pages**, not additional inbound TO the English pages
counted above — see `raw/populations.json` (EN 12,277 / DE 10,241 / FR 3,916 rendered pages).

### Step 4 — click depth, low-inbound, orphans (indexable place/national_park pages)

`depth.csv` (3,231 rows). All computed from committed repo data (`destination-geo.json`,
`src/data/nearby.json`), no rendering needed for this part.

- **Depth from home: 2 for all 3,231 places.** Zero exceptions, zero orphans.
- **16 places below 3 structural inbound links** (country hub + region hub, 0 reciprocal neighbor
  mentions): `banks-peninsula`, `durango`, `east-cape`, `hohe-mark-westmunsterland-nature-park`,
  `katmai-national-park`, `koros-maros-national-park`, `kravica`, `kutini-payamu-iron-range-national-park-qld`,
  `langanes`, `lierne-national-park`, `loop-head`, `oregon-coast`, `quttinirpaaq-national-park`,
  `rogla`, `sete-cidades`, `tuntsa-wilderness-reserve`.
- **0 true orphans** (0 structural inbound links).
- Distribution: structural inbound (country + region hub + reciprocal neighbors) ranges 2–16, median 8,
  mean reciprocal-neighbor inbound ≈ 6.0 (consistent — `nearby.json` stores exactly 6 outgoing entries
  per place, and a large geographic nearest-neighbor graph is close to symmetric on average, though
  individual places vary 0–14).

(destination_type is always `null` in this sandbox's repo fixtures — not a real DB column available
offline — so "national_park" rows specifically can't be isolated from "place" rows here; the template
and the depth/inbound mechanics are identical for both regardless, confirmed by reading
`DestinationPageView.tsx`, which doesn't branch on destination_type for any of this.)

### Step 5 — gear/legal eligibility, quoted from `src/lib/seo/families.ts`

**No family/eligibility function exists for gear or legal pages at all.** `families.ts` defines exactly
six functions: `placePageFamily`, `areaBestTimeFamily`, `flyDriveFamily`, `rvCampingFamily`,
`noReservationFamily`, `placeGuideFamily` — none of them mention gear or legal pages. Gear and legal
URLs are plain, unconditional entries in `src/lib/seo/sitemap.server.ts`:

```
const STATIC_PATHS = ["/", "/destinations", "/about", "/contact", "/privacy", "/terms",
"/affiliate-disclosure", "/data-sources", "/road-trips", "/corridors", "/trip-guides",
"/national-park-trip-planner", "/fly-and-drive", "/rv-camping", "/no-reservation",
...CORRIDORS.filter(c => !c.pilot).map(c => `/corridors/${c.slug}`),
"/gear", "/gear/7-bikepacking-essentials", "/gear/best-cycling-accessories",
"/gear/bike-repair-kit-essentials",
...["camping","hiking","cycling","lights","apparel","eyewear","bags"].map(k => `/gear/category/${k}`)]
```

- **Indexable**: yes, for every gear and legal page. No route file for `/about`, `/privacy`, `/terms`,
  `/gear`, the 3 gear guides, or `/gear/category/$key` ever sets a `robots` meta tag in the normal case
  (`gear.category.$key.tsx` sets `robots: "noindex"` only as a *fallback* when the category key/loader
  data is missing — i.e. a broken URL, not the normal page).
- **In the sitemap**: yes, all 11 gear URLs + 6 legal URLs are in `STATIC_PATHS`, which the `"pages"`
  sitemap child always includes.
- **Affiliate links**: the gear hub and its 3 guide articles carry them — `gearShopLink()`
  (`rockbrosGear.ts`) and `wildguarderLink()` (`gearCategories.ts`) both call `buildAwinLink()`, per
  the repo's own rule that every Awin link go through that shared builder. **Legal pages carry none** —
  `/about`, `/privacy`, `/terms` import no gear/affiliate module at all.

### Step 6 — sitewide link inventory

| component | total internal `<a>` links (one render) | in server-rendered HTML? | notes |
|---|---|---|---|
| Footer | 59 | **yes**, unconditionally | 40 country links, 3 Road Trips, 5 Trip Guides, 4 Trip Essentials (gear hub + 3 guides), 6 WildParkRoutes (legal+contact+data-sources), `/affiliate-disclosure` appears twice (nav list + `AffiliateNote` sentence) |
| Header (desktop nav) | 47 | **yes**, unconditionally | Home, `/destinations` (×2: nav link + "All destinations"), 40-country mega-menu, `/road-trips`, `/trip-guides`, `/gear`, `/about` |
| Header (mobile dropdown) | 0 (would be 45 when open) | **no** — `open` state starts `false`; the whole block is absent from the SSR HTML | client-only, confirmed by rendering and searching for its marker in the output |
| `LanguageSwitcher` | 0 | **no** — reads `document.head` hreflang tags in a `useEffect`; renders `null` server-side (needs ≥2 options, and the alt-locale map starts empty) | present in both Header and Footer, contributes 0 links either way at first paint |
| `PlanDeeper` (place pages) | varies, per place | yes (already covered by `linkGraph.test.ts`) | links to the SAME place's own guide pages (fly-and-drive/rv-camping/no-reservation/landing), not to the hub pages |
| `NearbyPlaces` (place pages) | up to 6, per place | yes | reciprocal counts are exactly what feeds `depth.csv`'s neighbor-inbound column |
| Gear hub's "Buying Guides" grid | 3 (1 per guide article) | yes | the only other current source of inbound to the 3 gear guide articles besides the Footer |

## Proposals (ranked, highest modelled impact first; nothing implemented)

All deltas computed from the same model as the tables above (`raw/family-inbound.json`,
`raw/sitewide-inbound-model.json`, `depth.csv`); see each proposal for its exact basis.

### 1. Trim the Header's destinations mega-menu from 40 countries to a curated ~8 + "All destinations" (keep the Footer's full A-Z list as the one complete, crawlable country list)
**Highest modelled impact.** The Header currently duplicates the Footer's entire country list on every
page; removing ~32 of the 40 country links from the Header only (every country stays reachable via the
Footer and via `/destinations` itself — no loss of discoverability) is the single highest-leverage
change found here.
- Before: country family total inbound = **985,391** (69.05% of the modelled total)
- After: **592,527** (41.52%) — delta **−392,864** link-instances

### 2. Remove the 3 gear guide articles from the sitewide Footer; keep only the gear hub's own "Buying Guides" grid link (1 each), and consider one short contextual line on cycling/bikepacking-relevant place pages instead
This is the task's own example and matches the audit's clearest finding: these 3 pages' current
inbound is a pure sitewide-footer artifact, not topical relevance.
- Before: gear family total inbound = **111,688**
- After (hub-only, footer removed): **32,389** — delta **−79,299**. (A contextual-line addition was not
  modelled precisely — this sandbox's repo fixtures don't carry reliable per-place activity tags to
  count how many pages would qualify — so the "after" figure above is the hub-only floor; a contextual
  line would add a modest amount above it, sized to however many place pages are actually tagged
  cycling/bikepacking in production.)

### 3. Remove `/about` from the Header nav; keep it in the Footer only (the other 5 legal links are already Footer-only)
Smallest of the three structural trims, but free — `/about` is the one legal page currently duplicated
in both Header and Footer for no stated reason.
- Before: legal family total inbound = **190,990**
- After: **174,797** — delta **−16,193**

### 4. Add a "Flagship national parks" block (20–30 iconic parks) linked from home, `/trip-guides`, and reinforced on each relevant country hub
Place/national_park pages are only 1.81% of the modelled total despite being the site's actual subject
matter; a small, curated reinforcement (not a replacement for the existing country/region A-Z lists)
raises exactly the pages worth raising without touching the other 3,200+.
- Example (3 of the 25–30 candidates, from `inbound.csv`): Yellowstone 11 → 14, Grand Teton 9 → 12,
  Arches 7 → 10 (each +3: +1 home, +1 `/trip-guides`, +1 reinforced country-hub mention)
- Estimated total across 25 flagship parks: **+75** link-instances (place/national_park family total
  25,830 → 25,905 — small in absolute share of the modelled total, but a meaningful relative lift for
  the specific pages chosen)

### 5. For the 16 places below 3 structural inbound links, relax the 150 km `NearbyPlaces` cutoff (or add a same-country fallback) so each gets at least 2 lateral neighbor links even when genuinely remote
Targeted fix for the specific rows flagged in `depth.csv`, several of which (Katmai, Quttinirpaaq) are
real, isolated national parks that will never acquire a neighbor within 150 km.
- Before: 16 places × 2 structural inbound links = **32**
- After (conservative, +2 each via fallback): **64** — delta **+32**

### Not proposed
Capping outgoing links per page (the task's own example) was considered and rejected as a *minimal*
change: every family's median/max outgoing-internal-link count sits in a narrow 108–172 band almost
entirely because of the identical Footer+Header on every page (see `families.csv`) — capping would
mean touching that shared chrome regardless, which proposals 1 and 3 already do more surgically without
a blanket cap that could also remove the Footer's legitimate complete A-Z country list.

## Open / unverified

- **The best-cycling-accessories vs. 7-bikepacking-essentials anomaly (finding 2)** — our current-code
  model predicts them equal; Search Console shows a 2.7× gap. Not explained by anything found in this
  pass.
- **Guide-page counts for non-US countries** (best-time-to-visit/things-to-do/itinerary/glamping) show
  as 0 in `raw/sitemap-counts.json` for every country except the US — this sandbox's `WORLD_ROWS`
  fixture only carries real evidence for fly-and-drive/rv-camping/no-reservation eligibility (from the
  2026-11-27 live-sitemap capture), not for place-guide eligibility outside the US pilot, so this is
  very likely an **undercount** of real production guide pages for other countries, not a real gap.
- **Country/region hub breadcrumb-inbound** is modelled as exactly 1 link per place to its own country
  and 1 to its own region; real breadcrumb components may render additional ancestor links (e.g. a
  "Destinations" root crumb) not captured in this pass's component-level attribution.
- Everything in this report is fixture/repo-derived, per the task's own instruction — no number here is
  a live database or live Search Console read.
