# data-sources-0 — official data source verification

Branch: `data-sources-0` (from `origin/main`, never pushed to/merged into `main`). Read-only: no
DB writes, no migrations, no code changes outside `scripts/audits/data-sources-0/`.

**Note**: a separate, parallel Claude session (a different `Claude-Session`, Opus 5.5) independently
pushed a lighter-weight attempt at this exact branch/task while this one was running — it reached
the same headline conclusion (every host blocked) but stopped there, leaving `sources.json` as
null-valued stubs with no `coverage.csv`/`classification_preview.csv`. That commit was merged in
rather than discarded (see git history); this report and the fuller `sources.json` below are this
session's own, more complete pass.

## Headline finding

**Every one of the 11 distinct hosts across all 6 requested sources was blocked by this sandbox's
egress proxy** (`developer.nps.gov`, `api.doc.govt.nz`, `open.canada.ca`, `geogratis.gc.ca`,
`services.arcgis.com`, `environment.data.gov.uk`, `naturalengland-defra.opendata.arcgis.com`,
`cdda.eea.europa.eu`, `www.eea.europa.eu`, `data.gov.au`, `fed.dcceew.gov.au`), confirmed via the
proxy's own status/relay-failure log (`connect_rejected`, HTTP 403 on CONNECT — a policy denial,
not a timeout or a site error). `NPS_API_KEY` and `DOC_API_KEY` are also both absent from this
environment.

Per this task's explicit rule ("if a host is blocked, list it and stop for that source; do not
work around it"), **I did not create a new network environment or spawn a session elsewhere to
get around this**, unlike in other recent tasks in this conversation. This is a pure
reconnaissance/documentation report: nothing below was live-tested against a real API response.
Where I used `WebSearch` (a separate Anthropic service, not subject to this proxy's allowlist) to
find documented endpoint URLs, licence text and attribution strings, that is clearly labeled as
**documented, not verified** throughout `sources.json` — and the search results themselves were
frequently uncertain ("I didn't find…", "unconfirmed", "check directly") even for basic facts like
rate limits and exact licence names. Treat every endpoint URL in `sources.json` as "worth trying
first," not as confirmed-working.

**To actually complete this task's live checks**, this would need to run from an environment with
those 11 hosts allowlisted (or with proxy policy changed), and with `NPS_API_KEY`/`DOC_API_KEY`
set. I'm reporting that need rather than acting on it, per the "report only" instruction and the
explicit no-workaround rule.

## Per-source findings (full detail in `sources.json`)

| Source | Host(s) | Status | Key present | Confidence in documented facts |
|---|---|---|---|---|
| NPS | developer.nps.gov | blocked | NPS_API_KEY: **no** | low-medium |
| NZ DOC | api.doc.govt.nz | blocked | DOC_API_KEY: **no** | low |
| Parks Canada | open.canada.ca, services2.arcgis.com, geogratis.gc.ca | blocked | n/a (key-free per docs) | low (Trails APCA URL found directly; "Places administered by Parks Canada" has **no working API URL found at all**, only a human browsing page) |
| Natural England | services.arcgis.com, environment.data.gov.uk, naturalengland-defra.opendata.arcgis.com | blocked | n/a (OGL) | medium on the two FeatureServer URLs (direct hits, not guessed); low on which exact attribution string the *current* service metadata carries |
| EEA CDDA | cdda.eea.europa.eu, www.eea.europa.eu | blocked | n/a | low-medium; country-coverage gap (Estonia/Ireland/Türkiye) **could not be confirmed or denied** |
| CAPAD AU | data.gov.au, fed.dcceew.gov.au | blocked | n/a | medium that the dataset/resource exist and licence is genuinely "Not Specified" on the page; low on the exact 2024 field schema |

## Licence risks (documented, not verified)

- **CAPAD 2024 Terrestrial**: the dataset page itself says "Licence Not Specified." A CC BY 4.0
  default is *plausible* (the 2020 release and a related 2024 Marine dataset both use it) but is
  an inference, not a confirmed fact for this specific file. **Do not display CAPAD-derived
  content publicly under an assumed licence** until this is confirmed directly.
- **EEA CDDA**: no named licence found at all in anything searched — "no limitations to public
  access" was the closest statement found, which is not the same as a named open licence
  (CC BY, OGL, etc.). Same recommendation: don't rely on an assumed licence.
- **Natural England**: OGL is well-documented and low-risk, but the *exact current* attribution
  string on the live `National_Parks_England` FeatureServer couldn't be confirmed (an older,
  differently-licensed boundary layer exists with a different OS licence number — don't let the
  two get mixed up if someone copies the wrong metadata by hand later).
- **NZ DOC**: the task brief's stated CC BY 3.0 NZ / Crown Copyright attribution could not be
  independently confirmed against the API's own terms page (unreachable). Treat it as the working
  assumption until confirmed.
- **NPS**: public-domain US-government content is low risk, but any individual photo *within* an
  NPS response can carry a named, non-NPS photographer credit and its own restriction — the task's
  own instruction to filter on "credit is NPS, no ©" is sound, but the reliability of that field
  across real records is unverified here.

## Open questions

1. Does `api.doc.govt.nz` (named in this task) and DOC's separately-documented Open Spatial Data
   Portal (ESRI REST/GeoJSON, found via search) refer to the same thing, or are they two different
   integration points? Not resolved.
2. Is there a working REST/GeoJSON endpoint for "Places administered by Parks Canada" at all, or
   only the human-browsable `parks.canada.ca/voyage-travel/recherche-tous-parks-all` page? Not
   resolved — no API URL for this specific dataset was found anywhere in search results.
3. Does the current CDDA public vector release include or exclude Estonia, Ireland and Türkiye?
   Flagged by the task itself as a concern; genuinely unresolved either way.
4. Is there an NPS webcams endpoint at all? Not found in anything searched (only a third-party
   scraper's endpoint list, which didn't mention one).
5. Is `feespasses` a real NPS endpoint? Not checked (host blocked), not found in search.

## Our own published places (coverage.csv) — a local-data substitute, not a live API read

The task asked to read our own published places "read-only from the site's public API." This
site's own public backend host (checked via `.env`'s `SUPABASE_URL`, now pointing at a
`*.lovable.cloud` host rather than `*.supabase.co` — the project appears to have moved hosting
platforms since an earlier audit in this same repo) is **also blocked** by this sandbox's proxy.
I used the locally-committed `src/data/destination-geo.json` (slug → country/region for every
published place) instead — this is static, already-checked-out repo data, not a live call, and
I'm flagging the substitution explicitly rather than quietly treating it as equivalent.

**3,231 published places across 39 countries** (see `coverage.csv` for the full per-place
breakdown; top countries: us 500, it 198, nl 168, de 168, es 164, au 162, gb 144, ca 144…). This is
a notably larger and more international footprint than the 6 requested sources alone can cover —
most of Europe outside the EEA's confirmed membership, for instance, has no mapped source at all
in this pass.

One real mapping error I caught and fixed before finalizing: I initially mapped every `gb`
(country-code) place to Natural England. **Natural England's remit is England only** — Wales
(Natural Resources Wales), Scotland (NatureScot) and Northern Ireland (NIEA/DAERA) are different
bodies, none in this task's scope. Of 144 `gb` places, only 55 are actually in the `england`
region per our own data; the other 89 (Wales/Scotland/NI) now correctly show no mapped source
rather than a wrong one.

`coverage.csv` gives one row per published place (not deduplicated by country) per the task's
literal wording, but every place in the same country currently gets identical values — there is
no place-level signal to differentiate without live source data, which is itself worth noting as
a limitation of this pass rather than a feature.

## 653 national-park rows (classification_preview.csv) — honestly incomplete

Two independent reasons no row got a real verdict:

1. All 6 designation sources are blocked (above) — there is nothing to match against, for any
   country.
2. The "653" figure is a live-database fact. This offline session could only locally enumerate
   **172 candidate rows** from this repo's committed `catalog.json` files that carry a `kind`
   field (DACH 23, UK 15, south-europe 65, France 11 — 114 total) plus a clearly-labeled
   **heuristic** match on Canada's catalog (which has no `kind` field at all — I matched on the
   string "national park" in the name, found 58 more). The US (500 published places, no committed
   catalog file) and every Nordic/Benelux/Baltic/Balkan country added since are **not locally
   enumerable by kind in this session at all** — most of the stated 653 rows are simply not
   visible to me here.

Every row in `classification_preview.csv`, enumerated or not, carries verdict `UNVERIFIABLE` (or
`NOT_ENUMERATED` for the acknowledged gap) — never a guessed `confirmed` or `not a national park`.
Guessing a designation verdict without source data would be worse than reporting nothing.

## Proposed schema for storing official facts

```
official_facts (
  place_slug        text references destinations(slug),
  source_id         text,              -- 'nps' | 'nz_doc' | 'parks_canada' | 'natural_england' | 'eea_cdda' | 'capad_au'
  fact_type         text,              -- 'designation' | 'boundary' | 'trail' | 'facility'
  payload           jsonb,             -- the specific fact, shape varies by fact_type/source
  source_url        text not null,     -- the exact endpoint/record URL the fact came from
  retrieved_on       timestamptz not null,
  licence           text not null,
  attribution       text not null,
  media_included    boolean not null default false,
  primary key (place_slug, source_id, fact_type)
)

official_alerts (
  place_slug        text references destinations(slug),
  source_id         text,
  alert_text        text not null,
  source_url        text not null,
  retrieved_on       timestamptz not null,
  expires_at        timestamptz not null,   -- short TTL; a 24h hard cap per AGENTS.md addition below
  primary key (place_slug, source_id, retrieved_on)
)

official_boundaries (
  place_slug        text references destinations(slug),
  source_id         text,
  geometry          geometry(MultiPolygon, 4326),
  source_url        text not null,
  retrieved_on       timestamptz not null,
  licence           text not null,
  attribution       text not null,
  primary key (place_slug, source_id)
)
```

Every record of every kind carries its own `source_url`, `retrieved_on`, `licence` and
`attribution` — never inherited implicitly from a batch job, so a record can always be traced and
re-verified on its own, and a licence/attribution change in one source never silently applies to
another.

## What would need to happen to actually complete this task

1. Run this same audit from an environment with the 11 hosts above allowlisted.
2. Set `NPS_API_KEY` and `DOC_API_KEY` (server-side only — see the AGENTS.md line added below).
3. Re-run with real responses to confirm: rate-limit headers, image credit field reliability,
   the Parks Canada "places administered" API gap, the CDDA country-coverage question, and the
   CAPAD/EEA licence names.
4. Only then attempt the 653-row classification for real, against actual designation data.

---
*Everything in this report and its companion files (`sources.json`, `coverage.csv`,
`classification_preview.csv`) reflects what could be determined with zero live access to any of
the 6 requested sources. Re-running from a network-enabled environment is a prerequisite for a
real verdict, not an optional follow-up.*
