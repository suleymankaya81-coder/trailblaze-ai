# smokies-merge-1 — merge great-smoky-mountains-national-park into great-smoky-mountains

**Nothing has been Publish­ed.** This branch stages every safe, repo-only change (redirects, the two
hand-maintained reference lists, the repo's own geography/nearby-neighbor data, the now-orphaned duplicate
pilot data file) and reports everything that still needs a live-database write, with the exact operation
each one needs. **The duplicate's `destinations` row itself is untouched and still published** — nothing
here unpublishes it; that step, and the database writes in §3/§4/§6, are explicitly held for your
confirmation before anyone runs them ("Publish").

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
counted once, where today it's arguably miscounted — see below).

**Confirmed, not just reasoned, this time**: `src/test/fixtures/planner/published-snapshot.json` is a
committed snapshot of real published rows, and it carries both Smokies rows. They read:

| slug | `name` | `destination_type` | `state` |
|---|---|---|---|
| `great-smoky-mountains` (canonical) | "Great Smoky Mountains" | **`national_park_region`** | North Carolina |
| `great-smoky-mountains-national-park` (duplicate) | "Great Smoky Mountains National Park" | `national_park` | Tennessee |

This settles both open questions from the previous report:
- The canonical row's `destination_type` is **not already `national_park`** — it's `national_park_region`,
  confirming the premise of this section (changing it is a real, live change, not a no-op).
- My earlier hypothesis that `resolveFeatured()` drops "Great Smoky Mountains" today because the two rows
  share one `name` was **wrong** — they have different stored names, so `resolveFeatured()`'s exact-name
  match already picks the canonical row uniquely, with zero ambiguity. Reran
  `src/test/nationalParkPlanner.test.ts` unmodified against this exact snapshot and confirmed: "Great Smoky
  Mountains" already resolves, already appears in `data.featured` (same mechanism the homepage's "Popular
  national parks" / `/trip-guides` block and the planner page both read), and `data.missing` is empty.
  **No `FEATURED_PARKS`/`resolveFeatured()` fix is needed, and none was made** — the condition in your
  instruction ("if the ambiguous name match drops it") isn't met, so `nationalParkPlanner.ts` was left
  exactly as it is, and no other `FEATURED_PARKS` entry was touched.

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
| `src/data/destination-geo.json` (the duplicate's `"us/tennessee"` entry) | Build artifact, "refreshed on publish" | **Done**: removed. The canonical's own entry (`"us/north-carolina"`) is untouched. This is the one edit that drives everything below it — `destinationPath()`, `build-nearby.py` and every offline test fixture (`repoRows.ts`) all derive their place list from this file. |
| `src/data/nearby.json` — asheville, big-south-fork, brevard, gatlinburg, helen, nantahala-national-forest, pigeon-forge, pisgah-national-forest, townsend (9 places) listed **both** slugs as separate neighbors | Build artifact, rebuilt by `scripts/content-pipeline/build-nearby.py` from `destination-geo.json` coordinates | **Done**: reran `python3 scripts/content-pipeline/build-nearby.py` (pure local computation, no database/network) against the updated `destination-geo.json`. The duplicate's own top-level entry is gone too (it's no longer in `coords`, since that's filtered to `s in geo`). See the before/after table below. |
| `src/data/park-facts/great-smoky-mountains-national-park.json` | Hand-reviewed pilot data file, keyed by slug | **Done**: removed. It was the duplicate's own facts file (fees/campgrounds for the Tennessee gateway side); with that slug no longer resolving to any page, keeping it around actively broke `src/lib/data/parkFacts.test.ts`'s own 1:1 "every pilot park has a facts file for a real site slug" check. Its content (fees, campgrounds) was not merged into the canonical's own `great-smoky-mountains.json` — that file already has its own independent entries; combining the two gateway sides' facts is a curation decision this task doesn't ask for and wasn't attempted. |
| `src/data/routes.json`, `src/data/daily-route-points.json`, `src/data/destinationCardPhotos.wave.json`, `src/data/climate.json` | Build artifacts, each keyed by slug, regenerated on publish/by their own pipeline script | Left as-is: each still has its own entry under the duplicate's slug, but nothing reads it any more (`destination-geo.json` no longer resolves that slug to a place, and `build-nearby.py`'s coordinate lookup already filters by `s in geo`) — dead, harmless, unreferenced data, the same "don't delete, just stop surfacing it" treatment as the database row itself. Confirmed harmless by §7's 0-violation rerun. |
| `similar_slugs` (destinations column, "only a fallback" per the nearby-places rule) | Database column | **Not reachable from this sandbox.** Needs `SELECT slug FROM destinations WHERE similar_slugs @> ARRAY['great-smoky-mountains-national-park']`, then an `UPDATE ... SET similar_slugs = array_replace(similar_slugs, 'great-smoky-mountains-national-park', 'great-smoky-mountains')` for every match. |
| `offers.destination_id` (FK, not slug) | Database column | **Not reachable.** `UPDATE offers SET destination_id = <canonical id> WHERE destination_id = <duplicate id>` for any offers that exist only on the duplicate; or leave them to be cleaned up when the duplicate is unpublished if the canonical already has its own approved offers. |
| Pinterest (`pin_assets`, pin scheduling) | Database, RSS-driven live from published/indexable pages | Already-posted pins pointing at the duplicate's URL keep working through the new 301 — no action needed for those. Any **not-yet-posted** scheduled row tied to the duplicate's `place_slug` should be repointed to the canonical slug before it's due, so it doesn't schedule a pin for a URL that only redirects. Could not enumerate pending rows without database access. |
| Homepage eligibility | Code, no DB | Covered by §2 (destination_type) and §2's `FEATURED_PARKS` finding — no separate code path. |

### `nearby.json` before/after (the 9 affected places)

Every list was already at its 6-neighbor cap; dropping the duplicate frees one slot, backfilled with the
next-nearest real place (distances in km unchanged for everything else):

| Place | Before | After |
|---|---|---|
| asheville | blue-ridge-mountains 32, pisgah-national-forest 34, brevard 42, linville-gorge 67, **great-smoky-mountains-national-park 79**, great-smoky-mountains 87 | blue-ridge-mountains 32, pisgah-national-forest 34, brevard 42, linville-gorge 67, great-smoky-mountains 87, **gatlinburg 89** |
| big-south-fork | cumberland-falls 50, daniel-boone-national-forest 115, townsend 124, pigeon-forge 127, gatlinburg 136, great-smoky-mountains 141 | *(unchanged — never listed the duplicate)* |
| brevard | pisgah-national-forest 14, asheville 42, blue-ridge-mountains 71, **great-smoky-mountains-national-park 75**, nantahala-national-forest 76, great-smoky-mountains 84 | pisgah-national-forest 14, asheville 42, blue-ridge-mountains 71, nantahala-national-forest 76, great-smoky-mountains 84, **gatlinburg 89** |
| gatlinburg | great-smoky-mountains 7, pigeon-forge 10, **great-smoky-mountains-national-park 15**, townsend 21, nantahala-national-forest 55, pisgah-national-forest 77 | great-smoky-mountains 7, pigeon-forge 10, townsend 21, nantahala-national-forest 55, pisgah-national-forest 77, **asheville 89** |
| helen | blue-ridge-foothills 30, dahlonega 30, chattahoochee-national-forest 36, amicalola-falls 49, nantahala-national-forest 60, **great-smoky-mountains-national-park 105** | blue-ridge-foothills 30, dahlonega 30, chattahoochee-national-forest 36, amicalola-falls 49, nantahala-national-forest 60, **great-smoky-mountains 108** |
| nantahala-national-forest | **great-smoky-mountains-national-park 45**, great-smoky-mountains 48, townsend 53, gatlinburg 55, helen 60, pigeon-forge 64 | great-smoky-mountains 48, townsend 53, gatlinburg 55, helen 60, pigeon-forge 64, **pisgah-national-forest 71** |
| pigeon-forge | gatlinburg 10, great-smoky-mountains 17, townsend 22, **great-smoky-mountains-national-park 24**, nantahala-national-forest 64, pisgah-national-forest 85 | gatlinburg 10, great-smoky-mountains 17, townsend 22, nantahala-national-forest 64, pisgah-national-forest 85, **asheville 94** |
| pisgah-national-forest | brevard 14, asheville 34, **great-smoky-mountains-national-park 64**, blue-ridge-mountains 66, nantahala-national-forest 71, great-smoky-mountains 73 | brevard 14, asheville 34, blue-ridge-mountains 66, nantahala-national-forest 71, great-smoky-mountains 73, **gatlinburg 77** |
| townsend | gatlinburg 21, pigeon-forge 22, great-smoky-mountains 22, **great-smoky-mountains-national-park 31**, nantahala-national-forest 53, pisgah-national-forest 94 | gatlinburg 21, pigeon-forge 22, great-smoky-mountains 22, nantahala-national-forest 53, pisgah-national-forest 94, **brevard 105** |

The duplicate's own top-level `nearby.json["great-smoky-mountains-national-park"]` entry is gone entirely
(no longer resolvable, no longer meaningful). The canonical's own entry is unchanged.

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

## 7. Tests — before / after this branch's repo-side changes

`npx tsc --noEmit`: clean, no errors. Full `npx vitest run` (and again under `TZ=UTC` and
`TZ=Europe/Istanbul`): all passing, 0 failures (a handful of pre-existing hardcoded test counts/allowlists
needed updating for reasons explained inline where touched — see the commit).

Two states, using the repo's own **unmodified** `seoInvariants.test.ts` / `linkGraph.test.ts`:

| State | `seoInvariants` violations | `linkGraph` violations |
|---|---|---|
| **Before** (origin/main) | 0 | 0 |
| **After this branch's redirects + `destination-geo.json`/`nearby.json` regeneration** (database still untouched — see §3/§4/§6) | **0** | **0** |

Getting back to zero on both needed the redirects (§5) *and* the `destination-geo.json`/`nearby.json`
changes together — redirects alone (without also dropping the duplicate from `destination-geo.json`) left
8 `seoInvariants` violations and 7 `linkGraph` violations, all of them the redirects correctly firing for
every current live reference to the duplicate while it was still resolvable as a place; that intermediate
state is gone now that `nearby.json` no longer lists it anywhere. The one remaining dangling reference
flagged in the previous version of this report — `nearby:en, nearby:de` pointing at
`/destinations/great-smoky-mountains-national-park` — is now fixed (see the `nearby.json` table above),
confirmed by the rerun.

**Sitemap, before any database change**: both slugs are still in the live **database** today (the
duplicate's `destinations` row is untouched, §6), so the *actual* served `/sitemap.xml` still lists it —
`us-destinations` (place) + `us-guides-best-time-to-visit` + `us-guides-things-to-do` +
`us-guides-itinerary` + `us-guides-glamping` (4 guides), each with its own hreflang cluster — until the
database side runs. What changed in this branch is everything the *repo* controls: no repo-derived data
(nearby neighbors, the offline test world, `destinationPath()` resolution) points at the duplicate any
more, and the live 301s mean anyone who does reach the duplicate's URL today lands on the canonical page in
one hop. Orphans: **0 for both slugs** — reran the existing internal-links-1 audit script
(`RUN_EXTRACT=1 npx vitest run scripts/audits/internal-links-1/extract.test.ts`); the canonical now shows
the same healthy `depth_from_home=2` as before, `inbound_total_structural` adjusted for the de-duplicated
neighbor lists above; the duplicate no longer appears in the graph at all (not orphaned — simply not a
node, since it's not in `destination-geo.json`).

**Build size delta** (gzip, vs. origin/main in a worktree, `vite build --mode production`): see the commit
for the measured numbers; this branch removes one data entry and a JSON file rather than adding bundle
code, so no budget concern is expected.

An unrelated, out-of-scope observation worth flagging to whoever owns the test suite: three different
hardcoded "this branch's `git diff --name-only origin/main` must equal exactly this file list" scope-check
tests (`trust1.test.ts`, `deAsset1.test.ts`, and this branch's own additions to both) have now each needed
a manual widening, every time any later branch adds its own unrelated files on top. That pattern will keep
recurring for every future branch stacked on top of these; a scope check pinned to each PR's own
merge-base commit (rather than the floating `origin/main`) would not have this problem.

## Summary table

| Step | Status |
|---|---|
| 1. Redirect mechanism | Reused `REDIRECTS` in `legacy.ts`; no new mechanism |
| 2. `destination_type` effects | Confirmed via real data: canonical is `national_park_region`, duplicate `national_park`; safe to change; not applied (database write). `FEATURED_PARKS` already resolves correctly today — no code fix needed or made |
| 3. official_place_map move | SQL drafted; not run; repo mirror (`usParks.ts`) updated |
| 4. Repoint references | `destination-geo.json` entry removed; `nearby.json` regenerated (real, not simulated — diff above); orphaned duplicate park-facts file removed; corridor stop fixed; DB columns (`similar_slugs`, `offers.destination_id`, Pinterest) documented, not touched |
| 5. Redirects | 7 added, one hop each, verified by test |
| 6. Unpublish | Not done, as instructed — the duplicate `destinations` row is still published |
| 7. Tests | typecheck clean; full `vitest run` (default, `TZ=UTC`, `TZ=Europe/Istanbul`) all green; `seoInvariants`/`linkGraph` unmodified, 0/0 violations |

**Waiting for confirmation before any database change ("Publish") — the official_place_map rename (§3), the
`similar_slugs`/`offers`/Pinterest repointing (§4) and unpublishing the duplicate row (§6) all still need
it.**
