# data-sources-0: official data source verification — BLOCKED

**Setup**
- Branch `data-sources-0`, created from `origin/main` at cfc98b7b.
- Report only: no site code, data or database changes. No API key was read, printed or stored.

**Status**
- **No source could be verified.** Every source host is blocked by this cloud environment's network allowlist: the agent proxy refuses the connection (`CONNECT tunnel failed, response 403`).
- Per the task rules, the audit **stopped for each source**. No workaround was tried: no mirrors, archives or guessed endpoints.

**API keys**
- `NPS_API_KEY`: **not set** in this session.
- `DOC_API_KEY`: **not set** in this session.
- Both sources were skipped for that reason as well.

## Blocked hosts (checked 2026-12-08, User-Agent `WPR-data-audit`, ≤ 1 request/s)

| Source | Host(s) tried | Result |
|---|---|---|
| 1. NPS API | `developer.nps.gov` | proxy 403 (key also missing) |
| 2. NZ DOC API | `api.doc.govt.nz` | proxy 403 (key also missing) |
| 3. Parks Canada (open.canada.ca) | `open.canada.ca` | proxy 403 |
| 4. Natural England | `naturalengland-defra.opendata.arcgis.com`, `services.arcgis.com` | proxy 403 |
| 5. EEA NatDA / CDDA | `www.eea.europa.eu`, `sdi.eea.europa.eu` | proxy 403 |
| 6. Australia CAPAD 2024 | `data.gov.au`, `fed.dcceew.gov.au` | proxy 403 |

Only `wildparkroutes.com` (the site's public pages) answered: HTTP 200.

**Hosts to allow for a real run**
- These are the hosts above.
- The download and FeatureServer hosts that the dataset pages link to (Parks Canada, Natural England, EEA, CAPAD) can only be named once those pages are readable. They are deliberately not guessed here.

**Keys to provide**
- Provide `NPS_API_KEY` and `DOC_API_KEY` as environment secrets for this environment.
- They must be server-side only, never in the repo.

## Deliverables not produced, and why
- **`sources.json`:** written with every source marked blocked. All verified fields (endpoint, auth, limits, licence, attribution, media policy, refresh interval) are `null`; nothing was filled from memory.
- **`coverage.csv` and `classification_preview.csv`:** **not produced.**
  - Both need the source data: designations, boundaries, trails, facilities, alerts and media.
  - Matching the 653 national-park rows with no source data would mark every row "no match", which would be misleading.
- **`samples/`:** empty; no payload could be fetched.

## Proposed schema for official facts (independent of the blocked checks)
Every record carries `source_id`, `source_url`, `retrieved_on` (ISO datetime), `licence`, `attribution` and `extraction` (`parsed` / `verbatim`).

| Table | Fields | Notes |
|---|---|---|
| `official_sources` | `id`, `name`, `endpoints[]`, `auth` (`none` / `api_key_header` / `api_key_query`; never the key itself), `rate_limit`, `licence`, `licence_url`, `attribution`, `media_policy`, `refresh_interval`, `verified_on` | |
| `official_place_facts` | `place_slug`, `source_id`, `designation`, `designation_level` (national park / other protected area), `iucn_category`, `fact_key`, `value`, + common fields | |
| `official_alerts` | `place_slug`, `source_id`, `category`, `title` (verbatim), `body` (verbatim), `published_at`, `retrieved_on`, `expires_at` = `retrieved_on` + 24 h, + common fields | Never summarized; hidden after expiry. |
| `official_boundaries` | `place_slug`, `source_id`, `geometry` (simplified GeoJSON, server-only), `area_km2`, + common fields | |
| `official_trails` | `place_slug`, `source_id`, `name`, `length_km`, `geometry`, `status` (+ `status_checked_at`), + common fields | |
| `official_media` | `place_slug`, `source_id`, `url`, `credit`, `copyright` (null means public domain only when the source says so), `licence`, + common fields | Only media whose licence allows reuse is displayed. |

## Open questions
1. Allow the hosts listed above (and the data hosts the dataset pages name) for a real run, or run the audit from a machine with open network access?
2. Where should the NPS and DOC keys live: environment network secrets (preferred, server-side) or environment variables?
3. Should `classification_preview.csv` treat "protected area but not a national park" rows as candidates for the reviewed rename/type list from planner-1 (`scripts/audits/planner-1/proposed-renames.sql`)?
