# official_facts payload shapes

**Method note (read this first):** Step 1 asked for live read-only SELECTs against `official_facts`.
This session's sandbox cannot reach the current DB host
(`c--f3ae5d7f-c493-45f8-9b84-f4aa1560d7a1-prod.lovable.cloud` — confirmed via a direct connection
test, not a timeout) and, unlike a prior task in this same project, this particular session type
cannot switch its own network to a newly-allowlisted environment either (`create_environment`
with `switch_session: "network_only"` returned "this kind of session cannot be moved to another
environment while it runs"). A prior task in this project also showed that asking a *separate*
child session to run a credentialed DB read on this session's behalf is the wrong move — one such
session declined on principle, saying it won't act on another AI session's claims no matter how
verifiable, and that the real user has to ask directly. Repeating that pattern a third time would
just be iterating phrasing to get past a sound objection, so I didn't.

Instead, these shapes are **derived directly from the ingestion writer itself**,
`src/lib/official/npsIngest.server.ts` (committed to `main`, read in full) — which is arguably
*more* authoritative than a live sample row for the question "what keys can this column contain,"
since it's the one piece of code that ever writes to `official_facts.payload`. A live sample only
shows what one specific row happens to have non-null; the writer shows the complete possible
shape per `kind`, taken straight from the NPS API's own field names. What a sample row *would* add
— whether these fields are actually populated for most parks, or mostly null/sparse — is **not
knowable from code alone** and is flagged as an open question below rather than guessed.

## kind = "park"

One row per park (`external_id` = NPS `parkCode`, e.g. `"acad"`). Source: NPS `/parks` endpoint,
filtered through `pick()` to these keys only (everything else NPS returns is dropped on ingest):

```json
{
  "fullName": "string",
  "name": "string",
  "designation": "string (e.g. \"National Park\", \"National Historical Park\")",
  "states": "string (comma-separated state codes, e.g. \"UT\")",
  "description": "string (long-form prose)",
  "latitude": "string (NPS returns this as a string, not a number)",
  "longitude": "string",
  "directionsInfo": "string",
  "directionsUrl": "string (https://www.nps.gov/... or recreation.gov)",
  "weatherInfo": "string",
  "operatingHours": "array of objects (name, description, standardHours per weekday, exceptions) -- NOT flattened by the ingester, passed through as NPS returns it",
  "contacts": "object ({ phoneNumbers: [...], emailAddresses: [...] }) -- passed through as-is",
  "addresses": "array of objects (physical/mailing, line1/line2/line3, city, stateCode, postalCode) -- passed through as-is",
  "activities": "array of strings (names only -- the ingester maps NPS's {id,name} objects down to just the name string, see names() in npsIngest.server.ts)",
  "topics": "array of strings (same name-only flattening as activities)"
}
```

`entranceFees`/`entrancePasses` on the same NPS `/parks` response are **not stored under kind
"park"** — the ingester splits them out into separate `kind: "fee"` rows (see below), one row per
fee/pass entry, not nested inside the park payload.

## kind = "fee"

One row per entrance fee OR entrance pass entry (NPS's `entranceFees[]` and `entrancePasses[]`
arrays on the same `/parks` response, flattened to individual rows). `external_id` is synthesized
as `` `${type}:${slugified title}` `` (de-duplicated with a numeric suffix if two fees on the same
park slugify to the same title):

```json
{
  "type": "\"entrance_fee\" | \"entrance_pass\"",
  "cost": "string (NPS returns this as a string like \"35.00\", not a number -- do not parse as currency without checking)",
  "title": "string (e.g. \"Private Vehicle\", \"America the Beautiful Annual Pass\")",
  "description": "string, optional (often empty/absent for simple per-vehicle fees)"
}
```

## kind = "campground"

One row per NPS `/campgrounds` entry for the park. `external_id` = NPS's own campground `id`
(a UUID-like string, stable across runs):

```json
{
  "name": "string",
  "description": "string",
  "latitude": "string", "longitude": "string",
  "reservationInfo": "string",
  "reservationUrl": "string (almost always recreation.gov when present)",
  "regulationsOverview": "string",
  "regulationsurl": "string (NOTE: NPS's own field is lowercase 'url' here, inconsistent with the park-level directionsUrl/reservationUrl casing -- carried through as-is, do not assume uniform casing when reading this payload)",
  "fees": "array of objects (NPS campground fee schedule: title, cost, description) -- passed through as-is, NOT the same shape as kind=\"fee\" rows",
  "amenities": "object (NPS's own amenities object: many boolean/string fields like toilets, laundry, campStore, dumpStation, cellPhoneReception, firewoodForSale, etc.) -- passed through as-is, not flattened",
  "campsites": "object (NPS's own breakdown: totalSites, group, horse, tentOnly, electricalHookups, rvOnly, walkBoatTo, other)",
  "numberOfSitesReservable": "string (NPS returns this as a string, not a number)",
  "numberOfSitesFirstComeFirstServe": "string",
  "operatingHours": "array (same shape as park-level operatingHours)",
  "directionsOverview": "string",
  "accessibility": "object (NPS's own accessibility object)",
  "weatherOverview": "string",
  "addresses": "array (same shape as park-level addresses)",
  "contacts": "object (same shape as park-level contacts)"
}
```

No field here is literally named "RV size limit" or "hookups" as a single value — RV-relevant
facts are spread across `campsites.rvOnly`/`campsites.electricalHookups` (counts, not a size
limit) and free text inside `description`/`regulationsOverview`. **Do not synthesize an "RV size
limit" or "hookups" display field from this payload without a real sample to check against** —
this is exactly the kind of inference the task's hard rules forbid; if the UI wants that fact, it
should come from `park-facts/<slug>.json` (which already models `rv_limit`/`hookups` as reviewed,
sourced facts) or be left out, not pattern-matched out of free text here.

## kind = "visitor_center"

One row per NPS `/visitorcenters` entry. `external_id` = NPS's own visitor-center `id`:

```json
{
  "name": "string",
  "description": "string",
  "latitude": "string", "longitude": "string",
  "directionsInfo": "string",
  "directionsUrl": "string",
  "operatingHours": "array (same shape as park-level)",
  "amenities": "object (NPS's own visitor-center amenities object, different field set from campground amenities)",
  "contacts": "object", "addresses": "array"
}
```

## Media (official_media / official_media_public) — not a "kind" of official_facts, separate table

From the same `/parks` response's `images[]` array, written to `official_media`, not
`official_facts`:

```json
{ "url": "https:// only (non-https images are dropped by the ingester)", "credit": "string | null",
  "caption": "string | null (falls back to the image's \"title\" if \"caption\" is absent)",
  "alt": "string | null", "copyright_flag": "boolean, computed by npsCopyrightFlag(credit) at ingest time" }
```

`official_media_public` (the view the task says media must be read through) additionally joins in
`source_name` and `licence` from `official_sources`, and only exposes rows where
`copyright_flag = false`.

## Open questions this code-reading pass cannot answer (need a live read)

1. **Actual fill rate**: of the 61 reviewed US park mappings, how many have `kind: "fee"` /
   `"campground"` / `"visitor_center"` rows at all, vs. only `kind: "park"`? The ingestion script
   has clearly run at least once (the committed `official_place_map` rows and this file's own
   existence imply so), but whether it has run to completion for facts (not just alerts) and how
   complete the result is, is unknown from code alone.
2. **Null frequency within populated rows** — e.g. does `reservationUrl` exist on most
   campgrounds, or is it usually null? This matters directly for how often the UI's campground
   table will show a reservation link vs. nothing.
3. Whether any park currently has **both** a `park-facts/<slug>.json` entry AND conflicting
   `official_facts` data for the same concept (fees, mainly) — the task's rule 3 ("if both exist
   and disagree, report it, do not guess") needs a real comparison to produce anything; `getOfficialPlace`
   is written to report this at request time from whatever data a live environment actually has
   (see `src/lib/official/officialPlace.server.ts`), but this offline pass can't enumerate real
   disagreements today.

Whoever next runs this with real DB access should re-run this inspection for real and replace this
file's inferences with confirmed samples — treat everything above as "the code says this is
possible," not "this is what you'll see."
