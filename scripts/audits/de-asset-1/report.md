# de-asset-1 — "Reservierung in US-Nationalparks" on the German no-reservation hub

## What the hub was, and its eligibility

The route reused is `/de/no-reservation` (`src/routes/de.no-reservation.index.tsx`), the German version of
the existing `/no-reservation` hub (`src/routes/no-reservation.index.tsx`). Before this change, the German
route reused the English route's `component` (`HubPage`) directly and its `loader`/`head()` verbatim
(`deHead(en.head?.(ctx))`): a search box, a country/US-region filter, a grid of `PlaceCard`s (one per place
in the `no-reservation` guide family) and a server-rendered "All N guides A–Z" list — all built from
`getHubEntries({ family: "no-reservation" })`, i.e. the same `GuideHub` component also used by `/fly-and-drive`
and `/rv-camping`.

**Indexability**: `src/lib/seo/families.ts`'s `noReservationFamily()` governs each *individual place's*
`/no-reservation/<slug>` guide page (indexable only past `noReservationIndexing()`'s boilerplate filter per
the root AGENTS.md "No-reservation indexing" rule) — it does not apply to this hub/index page, which is a
single static route, not a per-place family page. The hub's own indexability instead comes from: no `noindex`
in its `head()` (none present, before or after this change) and its presence in `STATIC_PATHS`
(`src/lib/seo/sitemap.server.ts:14`, `"/no-reservation"`), which the sitemap builder turns into a full
EN/DE/FR hreflang cluster the same way it does for every other static path. None of this changed: the route's
`head()` call is still exactly `deHead(en.head?.(ctx))` with the same `loaderData` shape handed to it (see
"Hard rules" below) and `STATIC_PATHS`/`sitemap.server.ts` were not touched.

## What changed

Added, inside the existing `<main>` of the same hub page, right after its existing answer-first lead
paragraph and before the existing search/filter UI (so the new content doesn't replace or hide the existing
guide list — it sits above it): a new section, `#reservierung-us-nationalparks`
(`src/components/guides/ReservationOverviewDE.tsx`), German-only (rendered only on `/de/no-reservation` via
a new `extra?: ReactNode` slot added to the shared `GuideHub` component, gated by a new DE-specific
`DeHubPage` component that is *not* used by the English or French routes — the English `/no-reservation` hub
is byte-for-byt unchanged, confirmed by `git diff --stat origin/main` touching only
`de.no-reservation.index.tsx` and the one new optional prop on `GuideHub.tsx`):

1. A two-sentence lead: what the four reservation categories mean, then "Diese Regeln ändern sich; prüfen
   Sie vor der Reise die offizielle Seite", linking to `/data-sources` (no `/de/data-sources` route exists,
   so this is the correct fallback per the task's own instruction — `<Link>` already resolves it to the
   plain English path automatically since no German route is registered for it).
2. The table: Park (linked to our own park page via `destinationPath`), Reservierung nötig?, Zeitraum,
   Quelle (an outbound link to the official NPS page), Geprüft am. Sorted by park name. Sticky header
   (`sticky top-20 md:top-24`, offset below the site's own sticky header so the two don't overlap),
   horizontally scrollable on mobile (`overflow-x-auto` wrapper, `min-w-[640px]` table).
3. A "Diese Übersicht zitieren" box below the table: a plain-text citation and a ready-to-copy HTML `<a>`
   snippet, both in plain read-only `<textarea>`s (select-and-copy, no JavaScript involved).

One link each was added from the German home page (`src/routes/index.tsx`, inside the existing "Trip
guides" section, right under the existing "No reservation needed" card and the planner link) and the German
`/trip-guides` equivalent (`src/routes/trip-guides.tsx`, right after its `FAMILIES` grid) — both gated on
`locale === "de"` (the same `useLocale()` pattern `HomePageView` already uses elsewhere on that page), so
neither the English nor the French versions of either page gained a new link. Anchor text: "Reservierung in
US-Nationalparks: Tabelle mit Quellen und Prüfdatum".

## Data: which parks are in the table, and which were omitted (and why)

The candidate list is `US_PARK_SLUGS` (`src/lib/official/usParks.ts`) — the same 61-park, already-reviewed
"US park pages" scope official-ui-1 established, so this task doesn't need a second, independently-curated
roster of "all US national parks". A park is included in the table only when **all** of the following hold,
checked in this order; the first that fails is the reported reason:

| Step | Requirement | Parks failing it |
|---|---|---|
| 1 | Published destination page exists for the slug | none failed this (all 61 have a published page) |
| 2 | A `src/data/park-facts/<slug>.json` file exists for the slug | 51 of 61 have no file at all — not in the current 11-park pilot's coverage |
| 3 | That file has a dated `entry.statement` fact | 4 of the remaining 10 have park-facts data (fees/campgrounds) but no entry statement: **acadia, arches-national-park, great-smoky-mountains-national-park, rocky-mountain** |
| 4 | The statement's own wording classifies without guessing (`classifyEntryStatement`, src/lib/data/reservationOverview.ts) | 0 — all 6 remaining statements matched the "no reservation currently required" wording cleanly |

**Included (6 rows, sorted by name as shown on the page):**

| Park | Reservierung nötig? | Zeitraum | Geprüft am | Quelle |
|---|---|---|---|---|
| Glacier | Keine | 2026 | 30.11.2026 | nps.gov/glac/.../vehicle-reservations.htm |
| Grand Canyon | Keine | – | 30.11.2026 | nps.gov/grca/.../permitsandreservations.htm |
| Grand Teton | Keine | – | 30.11.2026 | nps.gov/grte/.../permitsandreservations.htm |
| Yellowstone | Keine | – | 30.11.2026 | nps.gov/yell/.../permitsandreservations.htm |
| Yosemite | Keine | 2026 | 30.11.2026 | nps.gov/yose/.../reservations.htm |
| Zion | Keine | – | 30.11.2026 | nps.gov/zion/.../permitsandreservations.htm |

All six currently read "Keine" (no reservation needed), each from its own dated, NPS-sourced `entry.statement`
value — none was assumed or carried over from a different park. Glacier's and Yosemite's statements
explicitly scope themselves to "2026" ("Vehicle reservations will not be required in 2026" /
"...will no longer use a timed reservation system in 2026"), so the Zeitraum column shows "2026" for those
two as an honest signal that the policy is stated for this year specifically and could change for a later
one; the other four statements are unscoped ("–"). No row implies 2027 or any other year the source data
doesn't itself state, per the task's hard rule.

**Out-of-scope data file, excluded from both the table and the omitted-reasons accounting above:**
`src/data/park-facts/great-smoky-mountains.json` exists (a second site page for the same park's other
gateway side) but its slug, `great-smoky-mountains`, is not in `US_PARK_SLUGS` (only
`great-smoky-mountains-national-park` is the officially-reviewed slug for this park, per
official-ui-1/src/lib/official/AGENTS.md) — so it was never a candidate, to avoid double-counting one
national park as two rows under two different gateway slugs. It has no `entry` field either way.

**51 remaining `US_PARK_SLUGS` parks** have no park-facts file at all and are omitted for that reason; they
are not listed by name here (51 near-identical "no pilot data" reasons add little), but every one of them is
asserted by `src/test/deAsset1.test.ts` to be either in the table or in the omitted list with a reason, so
none can silently disappear.

## Mismatches between park-facts and official data

**None found, and none are possible for this specific fact.** `official_facts` (the separate NPS-ingestion
DB table behind `src/lib/official/officialPlace.server.ts`) only ever stores four `kind`s of row — `park`,
`fee`, `campground`, `visitor_center` — confirmed by reading every `add(code, kind, ...)` call site in
`src/lib/official/npsIngest.server.ts`, which maps the NPS `/parks`, `/campgrounds` and `/visitorcenters`
endpoints into those four kinds and nothing else. There is no "entry" or "reservation requirement" kind in
`official_facts` at all — the NPS `/parks` endpoint's `entranceFees`/`entrancePasses` fields cover fees, not
vehicle-reservation/timed-entry policy. So the `entry.statement` fact this table is built from exists **only**
in the hand-reviewed `park-facts` pilot files; there is no second source for it to disagree with, and the
existing fee-disagreement mechanism in `officialPlace.server.ts` (which does compare park-facts and
official_facts fees, and is unrelated to this table) was left untouched.

## Hard rules

- No new URL, no new route: the table lives inside the existing `/de/no-reservation` route.
- `head()`, canonical, hreflang and JSON-LD for this route are unchanged: the DE route still calls
  `deHead(en.head?.({ ...ctx, loaderData: entriesOnly }))` — the same function, on the same shape of
  loader data the English route's `head()` already expects (only `.find(e => e.heroImage)` over the
  entries array) — the combined `{ entries, reservations }` loader object is unwrapped back down to the
  bare entries array before being handed to `en.head()`, so its output is byte-identical to before.
  Confirmed by `src/test/deAsset1.test.ts`'s direct `head()` equality assertion, and by `seoInvariants.test.ts`
  and `linkGraph.test.ts` passing unmodified for every other family.
- No sitemap/robots change: `STATIC_PATHS` and `sitemap.server.ts` were not touched.
- JS budget / CLS / build size: see the PR description's test-plan checklist for the measured numbers.

## Labelled as unverified

- The exact `name` string each park's destination row stores (e.g. "Zion" vs. "Zion National Park") could
  not be confirmed against the live database from this sandbox (same constraint noted in
  `scripts/audits/official-ui-1/payload-shapes.md`); `getReservationOverview()` reads it live via the same
  `loadPublishedRows()` every other count/hub on the site already uses, so production will show whatever
  that table actually stores — this was not independently re-verified here.
- Whether `/de/no-reservation` is currently *crawled* (vs. merely indexable) was not checked — only that its
  `head()`/robots/sitemap membership are unchanged by this branch.
- This sandbox cannot reach the project's database (same `getaddrinfo ENOTFOUND ...lovable.cloud` failure
  noted in earlier audits): `npx vite dev` and requesting `/de/no-reservation` returns 500, because
  `loadPublishedRows()` throws when its query fails. This is **not a regression** -- `/no-reservation` (the
  English hub, unmodified by this branch) 500s in this same sandbox for the identical reason, confirmed by
  curling it directly. The screenshots below are therefore of the real `GuideHub`/`ReservationOverviewDE`
  React components rendered to static HTML with `renderToStaticMarkup` (sample `HubEntry` fixtures standing
  in for the hub's card grid, but the real `buildReservationOverview()` output, computed from the real
  `src/data/park-facts/*.json` files -- no fixture or invented data in the table itself) and the site's own
  compiled CSS, opened as a local file -- not a request through the live dev server. The component code is
  identical either way; what's unverified is only the live request path (routing, loader wiring end-to-end
  against a real database), which this sandbox cannot exercise for this hub in either language.
