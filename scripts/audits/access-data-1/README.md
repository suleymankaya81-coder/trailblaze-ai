# access-data-1 — official entry/reservation rules (staging)

Table `official_access_rules` (migrations 0039, 0040). 134 rows, all unreviewed; nothing on the site reads it.

- `fetch_pages.py` → `cache/pages.json.gz`: nps.gov planning pages per park code (fetched 2026-12-14/15).
- `build_rows.py`: batch 2/3 row list and the batch 1 re-label; every `required_text`, `season_text`, `conflict_text` and quoted note fragment is checked as an exact substring of a cached page of the same park. Writes `batch1_relabel.json`, `batch2.json`, `batch3.json`.
- `batch1.json` + `build_batch1.py`: the original 43 rows (fetched 2026-12-12), before the re-label.
- `REPORT.md`: per-batch report (park_entry rows first, conflicts, years, samples).
- `extract.py`, `ctx.py`: reading helpers. `parks.txt`: park code → place slug.
- Scope: only `park_entry` and `specific_feature` count as entry rules. `none_listed` rows have no scope and list the checked URLs.
- Conflicts (two nps.gov pages disagree): Glacier and Crater Lake (park entry), Lassen Volcanic (campgrounds).
- Sequoia / Kings Canyon (`seki`): one rule set on `sequoia-national-park`, `shared_place_slugs` links Kings Canyon. Padre Island: `designation = national_seashore`.
- Linked recreation.gov and other booking pages were recorded in notes but not read.
