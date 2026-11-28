# Noindex map (seo-structure-2)

**How to reproduce.** The counts come from repository data, produced by `noindex_counts.py` (output in `noindex_counts.json`). The live-sitemap counts use the 2026-11 snapshot saved by the earlier read-only audit. Run:

```bash
SITEMAPS=<saved sitemaps dir> PYTHONDONTWRITEBYTECODE=1 python3 scripts/audits/seo-structure-2/noindex_counts.py
```

**Search Console export.** `scripts/audits/seo-structure-2/gsc-noindex.csv` is **not present**. The 1,015 URLs that Search Console reports as "Excluded by noindex" are therefore **not classified**, and I did not guess at them. If you add the CSV, the script classifies each URL into the rules below and lists the URLs it cannot classify.

## Rules that emit noindex on an HTTP 200 page

| # | Rule | File | Robots value | Estimated pages (from repo data) |
|---|---|---|---|---|
| 1 | No-reservation page whose stored note is only boilerplate (new in this branch) | `src/lib/seo/guides.ts` `noReservationIndexing()`, used by `src/routes/no-reservation.$slug.tsx`, the sitemap and the hub | `noindex, follow` | See note 1 below |
| 2 | Trip Builder (personal tool) | `src/routes/trip-builder.$slug.tsx` (German route reuses its head) | `noindex, follow` | **3,169** en (road places with a stored route); **696** de (road places with a German page) |
| 3 | Viator place frame | `src/routes/experiences.place.$slug.tsx` | `noindex, nofollow, nosnippet` | **3,231** (one per published place) |
| 4 | Viator homepage frame | `src/routes/experiences.home.tsx` | `noindex, nofollow, nosnippet` | 1 |
| 5 | Viator corridor frame | `src/routes/experiences.$corridor.tsx` | `noindex, nofollow, nosnippet` | 24 (one per corridor) |
| 6 | Place page with no tagline or no hero image | `src/routes/destinations.$slug.$region.$place.index.tsx:130` | `noindex, follow` | **0** in the live sitemap snapshot (3,230 of 3,231 places listed; the one remaining is a slug/country-code name collision) |
| 7 | Place guide with `indexable=false` (thin, near-duplicate, or glamping with no stay offer) | `src/routes/destinations.$slug.$region.$place.$guide.tsx:122` | `noindex, follow` | Only countable in the DB. The earlier audit found none visible: all 1,856 US guides are indexable and no non-US guides exist |
| 8 | Corridor marked as pilot | `src/routes/corridors.$slug.tsx:63` | `noindex` | **0** (no corridor has `pilot: true`) |
| 9 | Filtered or paginated destination list (`?country=`, `?q=`, page > 1), en and fr | `src/routes/destinations.index.tsx`, `src/routes/fr.destinations.index.tsx` | `noindex, follow` | Open-ended (one per parameter combination) |
| 10 | Site search | `src/routes/search.tsx` | `noindex, follow` | Open-ended |

**Note 1 (rule 1).**

- About **2,180** live pages: 2,191 non-US URLs are in the live no-reservation sitemap, and 11 of them have a real note.
- The repository bundles give **2,349** boilerplate-only places and **11** with a real note, because they also include places that are not in the live list.
- US pages are unchanged: about 415 live pages, whose reviewed notes are stored in the DB.

## Rules that emit noindex on error pages (404 or 410, not "Excluded by noindex")

- Loader-missing pages return 404 with `noindex`. This covers the en/de/fr place, region and country routes, the fly-and-drive, rv-camping, no-reservation, road-trip and corridor detail pages, `$landing`, and gear categories.
- Legacy addresses get `410` plus `noindex` and `X-Robots-Tag` from `src/lib/seo/legacy.ts`. That is about 95,000 old URLs; the high-volume prefixes are also disallowed in robots.txt.

## Links pointing at noindex pages (A3)

- **robots.txt** does not block `/trip-builder/` or `/experiences/`, so crawlers can read their noindex. A test enforces this (`src/lib/seo/noindexFrames.test.ts`).
- **No nofollow was added.** These pages are `noindex, follow` or are frames, and a nofollow on the links would not change indexing.

**Links per page:**

| Link | Where it appears | Links per page | Pages |
|---|---|---|---|
| "Customize" link to `/trip-builder/<slug>` (TravelFlow) | Road place pages with a plan | 1 | about 3,169 en and 696 de |
| Viator frame `/experiences/place/<slug>` (ViatorPlaceBlock) | Place pages, place guides, fly-and-drive, rv-camping, no-reservation, road-trip detail | 1 iframe, plus 1 "Open tour listings separately" link that already has `rel="nofollow"` | every such page |
| Viator frame `/experiences/place/<slug>?limit=1` (TopShowcase) | Place pages | 1 extra iframe | every place page |
