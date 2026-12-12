# access-data-1 — official entry/reservation rules (staging)

Table `official_access_rules` (migration 0039). Rows are unreviewed; nothing on the site reads it.

- `batch1.json`: 43 rows for the first 21 parks (acadia … glacier), fetched from nps.gov on 2026-12-12.
- `build_batch1.py`: the row list; every `required_text`, `season_text` and quoted note fragment is checked as an exact substring of the fetched page text before a row is kept.
- Linked recreation.gov booking pages were recorded in notes but not read.
- Parks 22–61 are not collected yet.
