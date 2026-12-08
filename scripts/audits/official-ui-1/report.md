# official-ui-1: Official NPS data on US national-park place pages

Branch `official-ui-1`, branched from `origin/main` at `9d4fa964`. All work in this report stayed
read-only on the database (no migration was run against a live DB; see "DB access" below) and made
no new indexable URL except the one static page the task explicitly asked for (`/data-sources`).

## What shipped

1. **`getOfficialPlace(slug, parkFacts)`** (`src/lib/official/officialPlace.server.ts`) — server-only
   loader reading `official_facts` (fees/campgrounds/visitor centers), `official_media_public`
   (copyright-cleared photos) and `official_sources` (name/attribution). Local
   `src/data/park-facts/<slug>.json` wins for fees and campgrounds when it has them; `official_facts`
   only fills the gap. When both have a fee for the same label and the price digits differ, that is
   recorded in `disagreements` (never rendered on the page, never guessed at) rather than shown twice.
2. **"Official information" section** (`OfficialInformation.tsx`) on the destination page, right
   after Climate averages: fees, campgrounds, visitor centers, extra credited photos. Renders nothing
   when there is no data — never a placeholder. Every block ends with "Source: National Park Service,
   retrieved `<date>`". A non-English note says facts are shown in English, as published by the park
   (only the note is translated; the fact values never are).
3. **Alerts block** (`OfficialAlerts.tsx`), first item in the existing "Know before you go" section.
   Fetches `official_alerts_live` **client-side, after the page renders** (a `useEffect`, never in the
   SSR HTML — verified by a real static render in the test suite, not just a code read). Collapsed
   toggle row has a fixed 56px height so opening it, loading, erroring or finding zero alerts never
   shifts anything above it. Shows the park's own title/description/category verbatim, with the
   publish date, our retrieval time, a link to the official alert page, and "Source: National Park
   Service" — never "no alerts" or "safe" wording; an empty result shows only a link to
   NPS.gov/conditions. Closure/Danger categories sort first.
4. **`/data-sources`** static page (`src/routes/data-sources.tsx`): one card per configured source —
   licence, attribution, refresh interval, last verified — reading `official_sources` via a new
   `refresh_interval` column (migration `0037_official_sources_refresh_interval.sql`). English-only,
   linked from `STATIC_PATHS` and the footer, carries the required sentence "Alerts refresh every 3
   hours; always check the official site before you travel."
5. **`US_PARK_SLUGS`** (`src/lib/official/usParks.ts`) — the single list of the 61 reviewed US park
   slugs, shared by the loader, the alerts gate, and all of this task's own test/audit tooling, so they
   can never drift apart. Extracted from migration `0035`'s seed data (point-in-time copy; needs a
   manual update if `official_place_map` gains or loses reviewed US rows later).

## DB access (read this before trusting anything below that needed a live read)

This sandbox cannot reach the database host the project is currently on
(`c--f3ae5d7f-c493-45f8-9b84-f4aa1560d7a1-prod.lovable.cloud`) — confirmed by a direct connection
test, not a timeout — and this session type cannot switch its own network to a newly-allowlisted
environment either (tested with `create_environment`/`switch_session: "network_only"`). A prior task
in this same project showed that asking a separate child session to run a credentialed DB read on
this session's behalf is the wrong move: a peer AI session has no way to verify the request, and one
such session rightly declined on exactly that principle. Repeating the pattern a third time would
just be rephrasing to get past a sound objection, so this task did not.

Everywhere the task's own steps assumed a live SELECT, this was substituted with the next-best
verifiable source, always labelled as such:

- **Step 1 (payload shapes)**: derived from reading `npsIngest.server.ts`, the one piece of code that
  ever writes `official_facts.payload` — see `payload-shapes.md` for the full shape-by-`kind` table
  and its own "open questions this code-reading pass cannot answer" section (actual fill rate, null
  frequency, real disagreement counts). **Not** a live sample; what fields exist for most parks in
  practice is unknown until someone runs this from an environment that can reach the DB.
- **Step 7 (FAQ audit)**: compared against `src/data/park-facts/*.json` (the local, reviewed pilot
  file) rather than `official_facts`, for the same reason. See `faq-mismatches.csv` and the summary
  below.
- **Step 8 (tests)**: the DB-dependent behaviors of `getOfficialPlace` (empty result, fee
  disagreement, local-wins deferral) are tested against a **mocked** Supabase client
  (`officialUiLoader.test.ts`), not a live row. The "view-only reads" property is instead verified at
  the source-code level (`officialUiDataAccess.test.ts`): no `.insert(`/`.update(`/`.upsert(`/`.delete(`
  anywhere in the new read paths, alerts/media go only through `official_alerts_live`/
  `official_media_public`, never a base table.

Nothing here was invented to paper over this — every substitution is labelled in the file it lives in,
same as the data-sources-0 task before it.

## FAQ audit (Step 7 — report only, nothing changed)

Full table: `faq-mismatches.csv`. Only three destination slugs have any FAQ/JSON-LD content at all
(`src/lib/data/destinationAnswers.ts` is a 3-entry hardcoded pilot, not DB-backed):
`yellowstone`, `grand-canyon`, and `moab`.

- **Grand Teton — priority 1, a gap, not a mismatch.** No FAQ entry exists for slug `grand-teton` at
  all, so the page makes zero fee/reservation claims to check. `src/data/park-facts/grand-teton.json`
  does have a dated, sourced entry statement ("Grand Teton does not offer entrance reservations or
  timed entry...") that is not surfaced as a FAQ anywhere. Not wrong — just unused.
- **Arches — priority 2, a structural finding.** No FAQ entry exists for slug `arches-national-park`
  either. The only Arches-related reservation content lives under slug `moab` — a different
  destination page, and one that is **not** in `US_PARK_SLUGS` (it's a gateway-town grouping of
  Arches + Canyonlands, not an NPS unit). The practical result: the page that gets the new Official
  information/alerts sections (`arches-national-park`) has no FAQ, and the page with Arches FAQ
  content (`moab`) gets no official-data sections. The two features never appear together for
  Arches. That pairing is a product decision, not something this read-only step should fix.
  Content-wise: the campground/permit half of the `moab` FAQ ("Devils Garden Campground and Fiery
  Furnace hikes still require reservations or permits") is verified against
  `park-facts/arches-national-park.json`. The "no advance timed-entry reservations in 2026" half has
  no matching field in that file at all (unlike Yellowstone/Grand Canyon/Grand Teton, which each store
  an explicit `entry.statement`) — not shown wrong, just unverifiable with data this session can read.
- **Yellowstone and Grand Canyon**: both FAQ reservation statements are consistent with their
  `park-facts` entry statements. No fee amounts are quoted in either FAQ, so there's no digit-level
  risk there. Both FAQs were last checked 2026-10-17; the park-facts snapshots are dated 2026-11-30
  and say the same thing — noted only as a reminder to re-verify on the next content pass, not an error.

## Tests (Step 8)

New files: `officialUiSeoInvariants.test.ts`, `officialUiDataAccess.test.ts`, `officialUiLoader.test.ts`,
`officialUiComponents.test.ts` (95 tests, all passing). Covers:

- **SEO byte-identity**: for all 61 US park slugs (confirmed present in `destination-geo.json`),
  `head()` — title, description, canonical, robots, hreflang, FAQPage JSON-LD — is identical whether
  `officialPlace` is `null` or populated. `head()` never reads that field; this proves it directly
  rather than asserting it from reading the code. The pages sitemap gained exactly `/data-sources` and
  lost nothing previously known.
- **View-only / no secrets**: the new read paths contain no write call; alerts/media read only the
  reviewed public views; no secret env var name or hardcoded key-shaped literal appears anywhere in
  the new files; the two client-rendered components (`OfficialAlerts`, `OfficialInformation`) import
  no `*.server` module by value (type-only imports are erased at build time).
- **Loader behavior** (mocked Supabase, since the real DB is unreachable): empty `official_facts` →
  `null`; DB error → `null`; park-facts-has-fees → official fees never shown; a genuine fee
  disagreement is recorded in `disagreements` even when nothing else is left to display (see bug fix
  below); park-facts-has-no-fees → official fee fills the gap.
- **Components**: `OfficialInformation` renders nothing for null/empty data, shows every category with
  its source line when populated, and shows the (translated) English-only note on `/de`/`/fr` paths
  while never translating the fact values themselves. `OfficialAlerts`'s server-rendered markup — a
  real static render, not a code read — contains the collapsed row with its reserved 56px height and
  **never** contains alert text, the `<ul>`, or any reassuring wording, because the fetch only happens
  client-side after render. Severity sort and date formatting are tested as pure, exported helpers.

**Bug found and fixed by the loader test**: `getOfficialPlace` discarded a fee disagreement entirely
whenever `official_facts` had nothing else to show for a park (fees deferred to park-facts, no
campgrounds/visitor centers/media) — the early "nothing to show, return null" check didn't account for
`disagreements`, so the report-only disagreement note was silently lost. Fixed to also check
`disagreements.length` before returning `null`.

**Full suite**: `tsc --noEmit` clean. `vitest run` under both `TZ=UTC` and `TZ=Europe/Istanbul`: 918
passed, 4 pre-existing skips, identical counts in both timezones, no regressions anywhere else in the
suite. `linkGraph.test.ts`, `seoInvariants.test.ts` and `structureGuards.test.ts` (existing, broader
invariants) all pass unchanged.

**Build / JS budget**: `vite build --mode production` on this branch vs. a build of the pre-feature
merge-base commit (`9d4fa964`, same `node_modules`, via a disposable `git worktree`), gzip summed per
JS asset:

| | before | after | delta |
|---|---|---|---|
| total JS (gzip) | 1,035,318 B | 1,038,652 B | **+3,334 B (+3.26 KB)** |
| index chunk (gzip) | 493,331 B | 493,549 B | **+218 B (+0.21 KB)** |

Both well inside the task's +10 KB gzip budget (total and index chunk).

**Screenshots (CLS, 375px/1280px)**: a live dev-server screenshot of a real park page was not possible
this session (the loader needs the same unreachable DB), so these are a static render of a full
destination-page fixture (`fundy.json`'s captured shape, slug and `officialPlace` overridden to
Arches) with the production CSS bundle attached, opened in the pre-installed headless Chromium.
Confirmed at both widths: the alerts toggle row measures exactly 56px (its reserved height) and
`#official-information` renders without errors. Sent to the user as `screenshot-375.png` /
`screenshot-1280.png`.

## Open questions / follow-ups for whoever next has DB access

- Run a live SELECT against `official_facts` for a few of the 61 parks to confirm the payload shapes
  in `payload-shapes.md` and see actual null/fill rates — this was derived from the ingestion writer's
  code, not a sample row.
- Once reachable, run `getOfficialPlace` for all 61 parks and dump `disagreements` somewhere durable
  (a script, not manual review) — this report could not produce any real disagreement data this
  session, only prove the mechanism now preserves it correctly when it exists.
- Decide whether `moab`'s Arches content should move to (or be mirrored onto) `arches-national-park`,
  or whether Grand Teton should get a pilot FAQ entry — both are product calls flagged in Step 7, not
  fixed here.

## AGENTS.md

Three one-line rules appended to `src/lib/official/AGENTS.md` (see that file): the fixed
`US_PARK_SLUGS` scope and its drift risk, local park-facts winning over `official_facts` with
disagreements reported not guessed, and alerts being fetched client-side only for CLS/SSR-safety.
