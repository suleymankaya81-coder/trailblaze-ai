# smokies-merge-1 — merge great-smoky-mountains-national-park into great-smoky-mountains

**Nothing has been Publish­ed.** This branch stages the safe, repo-only code changes (redirects + two
hand-maintained reference lists) and reports everything else that needs a live-database change, with the
exact operation each one needs. The duplicate row is untouched and still published. Waiting for
confirmation before any database change ("Publish") runs.

## 1. Redirect mechanism (reused, not invented)

`src/lib/seo/legacy.ts`'s `REDIRECTS: Record<string, string>` — a flat exact-path → exact-path 301
dictionary, checked by `legacyResponse()`, which `src/server.ts` calls **before** the TanStack Router even
runs (so a 301 here wins over a live, matched route). This is the same mechanism that already answers
`/disclaimer`, `/planner`, `/guides`. No new redirect system was added; 7 entries were appended to the same
`REDIRECTS` object (listed in full under "5. Redirects" below).

One nuance this surfaced: neither slug has a German or French translation (`src/data/translated-places.json`
has no `de`/`fr` entry for either), so the existing `de.destinations.$slug.$region.$place.index.tsx` /
`fr...` routes already `302` an untranslated request straight to the plain English path
(`if (!tr) throw redirect({ href: destinationPath(dest.slug), statusCode: 302 })`). Redirecting
`/de/.../great-smoky-mountains-national-park` straight to the **English** canonical path (not to a `/de/`
canonical path) keeps this to one hop instead of chaining through that existing 302.

## 2. Effect of setting the canonical row's `destination_type` to `national_park`

Grepped every reader of `destinations.destination_type` (12 files). None of them are family eligibility
(`src/lib/seo/families.ts` never reads `destination_type` — fly-and-drive/rv-camping/no-reservation
eligibility is unaffected either way), sitemap membership, or robots/indexing (`sitemap.server.ts` and the
robots-meta builders never read it either — sitemap/indexing is governed only by `status = 'published'`).

The only consumers are additive counts and lists:
- `siteCounts.ts`'s `isPlannerPark()` → the sitewide "X national parks" count and the region hub's "at a
  glance" national-park count (`geo.functions.ts`'s `computeHubStats`).
- `nationalParkPlanner.ts`'s `getNationalParkIndex()` → whether the park can appear in the planner's park
  list and in `FEATURED_PARKS` (homepage "Popular right now" / `/trip-guides`' popular-parks block).

**Verdict: safe to change.** Recommend setting it, since every effect is additive and intended (one park
counted once, where today — see below — it's arguably miscounted or not counted at all).

**A concrete, unverified-but-reasoned finding**: `nationalParkPlanner.ts`'s `resolveFeatured()` only
accepts a `FEATURED_PARKS` entry when **exactly one** row in that country matches the name (exact or
`"<name> National Park"`). If the duplicate and canonical rows currently share the same stored `name`
(typical for an unintentional duplicate), "Great Smoky Mountains" in `FEATURED_PARKS` resolves to **zero**
matching rows today (two equally-plausible matches → ambiguous → reported as `missing`, logged via
`console.warn` in `getNationalParkIndex`) — i.e. this flagship park is likely **already absent** from the
homepage/planner featured list, independent of this merge. Could not confirm the two rows' actual stored
`name` values without database access; recommend checking `getNationalParkIndex()`'s `missing` array or
production logs. After the merge, with one row left, resolution becomes deterministic.

## 3. official_place_map (NPS code `grsm`)

`official_place_map` is a plain database table (`place_slug, source_id, external_id, reviewed, confidence,
matched_by, created_at`), not something `npsIngest.server.ts` writes — it's maintained by hand/migration.
The move is a single-row rename, nothing to deduplicate (same row, new `place_slug`):

```sql
UPDATE official_place_map
SET place_slug = 'great-smoky-mountains'
WHERE source_id = 'nps' AND external_id = 'grsm';
```

This cannot be run from this sandbox (no database access). Until it runs, official facts/alerts/photos for
"grsm" still attach to the duplicate slug, not the canonical one.

What **was** updated now (a repo file, not the database): `src/lib/official/usParks.ts`'s `US_PARK_SLUGS` —
the hand-maintained, repo-committed mirror of `official_place_map`'s reviewed US rows that the "Official
information" section, the alerts block and the audit tooling all share. Renamed the one entry in place
(alphabetical position unchanged) and left a comment pointing at the pending `UPDATE` above, so the file
doesn't silently claim the move already happened.

## 4. Repointing every reference

| Reference | Kind | Action |
|---|---|---|
| `src/lib/seo/corridors.more.ts` (Blue Ridge/Smokies gateway corridor `stops`) | Hand-written source | **Fixed now**: `"great-smoky-mountains-national-park"` → `"great-smoky-mountains"`. |
| `src/lib/official/usParks.ts` (`US_PARK_SLUGS`) | Hand-written source, mirrors `official_place_map` | **Fixed now** (see §3). |
| `src/data/nearby.json` — asheville, big-south-fork, brevard, gatlinburg, helen, nantahala-national-forest, pigeon-forge, pisgah-national-forest, townsend (9 places) all list **both** slugs as separate neighbors today | Build artifact, rebuilt by `scripts/content-pipeline/build-nearby.py` from `destination-geo.json` coordinates | **Not hand-edited.** Proven live with the repo's own fixtures (§7): once the duplicate drops out of `destination-geo.json` (i.e. is unpublished), `linkGraph.test.ts` itself reports the one remaining dangling reference — `nearby:en, nearby:de` still pointing at `/destinations/great-smoky-mountains-national-park` — which is exactly the regeneration `build-nearby.py` exists to fix. All 9 lists are already at their 6-neighbor cap, so deduping frees one slot each for the next-nearest real place, backfilled by the same script. **This is the one remaining step for zero link-graph violations after the database side runs.** |
| `src/data/destination-geo.json`, `src/data/routes.json`, `src/data/daily-route-points.json`, `src/data/destinationCardPhotos.wave.json`, `src/data/climate.json` | Build artifacts, each keyed by slug, regenerated on publish/by their own pipeline script | Each already has its own independent entry for both slugs; no action needed beyond the normal "refresh on publish" step once the duplicate is unpublished — nothing here *points at* the duplicate from another place's record. |
| `similar_slugs` (destinations column, "only a fallback" per the nearby-places rule) | Database column | **Not reachable from this sandbox.** Needs `SELECT slug FROM destinations WHERE similar_slugs @> ARRAY['great-smoky-mountains-national-park']`, then an `UPDATE ... SET similar_slugs = array_replace(similar_slugs, 'great-smoky-mountains-national-park', 'great-smoky-mountains')` for every match. |
| `offers.destination_id` (FK, not slug) | Database column | **Not reachable.** `UPDATE offers SET destination_id = <canonical id> WHERE destination_id = <duplicate id>` for any offers that exist only on the duplicate; or leave them to be cleaned up when the duplicate is unpublished if the canonical already has its own approved offers. |
| Pinterest (`pin_assets`, pin scheduling) | Database, RSS-driven live from published/indexable pages | Already-posted pins pointing at the duplicate's URL keep working through the new 301 — no action needed for those. Any **not-yet-posted** scheduled row tied to the duplicate's `place_slug` should be repointed to the canonical slug before it's due, so it doesn't schedule a pin for a URL that only redirects. Could not enumerate pending rows without database access. |
| Homepage eligibility | Code, no DB | Covered by §2 (destination_type) and §2's `FEATURED_PARKS` finding — no separate code path. |

## 5. Redirects added (`src/lib/seo/legacy.ts`, `REDIRECTS`)

| From | To |
|---|---|
| `/destinations/us/tennessee/great-smoky-mountains-national-park` | `/destinations/us/north-carolina/great-smoky-mountains` |
| `/de/destinations/us/tennessee/great-smoky-mountains-national-park` | `/destinations/us/north-carolina/great-smoky-mountains` |
| `/fr/destinations/us/tennessee/great-smoky-mountains-national-park` | `/destinations/us/north-carolina/great-smoky-mountains` |
| `/destinations/us/tennessee/great-smoky-mountains-national-park/best-time` | `/destinations/us/north-carolina/great-smoky-mountains/best-time` |
| `/destinations/us/tennessee/great-smoky-mountains-national-park/things-to-do` | `/destinations/us/north-carolina/great-smoky-mountains/things-to-do` |
| `/destinations/us/tennessee/great-smoky-mountains-national-park/itinerary` | `/destinations/us/north-carolina/great-smoky-mountains/itinerary` |
| `/destinations/us/tennessee/great-smoky-mountains-national-park/glamping` | `/destinations/us/north-carolina/great-smoky-mountains/glamping` |

No de/fr guide-page redirects: neither slug has a translated guide route at all (only the place page and
the *region-level* `best-time` climate hub have `de.`/`fr.` route files; the per-place `$guide` route —
best-time/things-to-do/itinerary/glamping — is English-only), so there is no live de/fr guide URL to
redirect. All seven redirects are single-hop (verified in §7 — `linkGraph.test.ts` fires every one of them
exactly once, with no chained second redirect).

**Flagged, unverified**: the 4 guide-page redirect *targets* (the canonical's own best-time/things-to-do/
itinerary/glamping pages) need their own `seo_landing_pages` content to exist (the `$guide.tsx` route 404s
via `getLandingBundle()` otherwise) — this is independent of the merge and could not be confirmed without
database access. Recommend confirming all four `destinationPath("great-smoky-mountains")/<guide>` URLs
return 200 before relying on those four redirects.

## 6. Not deleted, not unpublished

The duplicate's `destinations` row is untouched (still `status = 'published'`). Unpublishing it is the one
step deliberately left for after the redirects are confirmed live — per the task's own ordering and this
report's hard rule not to Publish yet.

## 7. Tests — before / mid-merge (code only) / after (simulated)

`npx tsc --noEmit`: clean, no errors.

Three states, using the repo's own **unmodified** `seoInvariants.test.ts` / `linkGraph.test.ts`:

| State | `seoInvariants` violations | `linkGraph` violations |
|---|---|---|
| **Before** (origin/main, no changes) | 0 | 0 |
| **Mid-merge** (redirects added now; database untouched — today's actual deployable state) | 8 — every family/locale bucket whose fixtures still link to the duplicate's now-redirecting URLs (`place:en` canonical+hreflang, 4× guide-family breadcrumbs, sitemap) | 7 — all seven new redirects fire exactly once each, confirmed one-hop, confirmed matching the exact `REDIRECTS` entries above |
| **After** (same tests, run against a temporary local copy of `destination-geo.json` with the duplicate's entry removed — modelling "database unpublished", **reverted before committing, not a real change**) | **0** | 1 — `nearby:en, nearby:de` still points at `/destinations/great-smoky-mountains-national-park` (confirms §4's `nearby.json` finding is the one remaining loose end; resolves when `build-nearby.py` reruns) |

The "mid-merge" numbers are not a regression: they are the redirects correctly intercepting every current
live reference to the duplicate while its database row is still published (exactly what "no redirect
chains" and "hreflang pairs consistent" were checked against) — the task's own point 6 means this state is
expected to persist until the database side runs. Full `npx vitest run` also shows one unrelated,
pre-existing failure in `src/test/trust1.test.ts` (a hardcoded file-scope allowlist that breaks on any
new branch's own commits, same issue already seen on the `de-asset-1`/`resolve-30` and `fix-trust1-test`
branches) — out of scope for this task, not touched.

**Sitemap, before any database change**: both slugs are currently in the sitemap — duplicate via
`us-destinations` (place) + `us-guides-best-time-to-visit` + `us-guides-things-to-do` +
`us-guides-itinerary` + `us-guides-glamping` (4 guides), each with its own hreflang cluster; canonical has
its own independent set. Internal links still pointing at the duplicate's URLs today: the 7 listed in §5
(sitemap self-references, hreflang alternates, 9 places' `nearby.json` entries, 1 corridor stop — the
corridor stop is already fixed in this branch). Orphans: **0 for both slugs today** — `depth.csv` from the
existing internal-links-1 audit script (`RUN_EXTRACT=1`) shows both at `depth_from_home=2`,
`inbound_total_structural=11`, no orphan flag.

## Summary table

| Step | Status |
|---|---|
| 1. Redirect mechanism | Reused `REDIRECTS` in `legacy.ts`; no new mechanism |
| 2. `destination_type` effects | Investigated; safe; not applied (database write) |
| 3. official_place_map move | SQL drafted; not run; repo mirror (`usParks.ts`) updated |
| 4. Repoint references | 2 hand-written files fixed; build artifacts + DB columns documented, not touched |
| 5. Redirects | 7 added, one hop each, verified by test |
| 6. Unpublish | Not done, as instructed |
| 7. Tests | typecheck clean; seoInvariants/linkGraph unmodified, before/mid/after shown above |

**Waiting for confirmation before any database change ("Publish").**
