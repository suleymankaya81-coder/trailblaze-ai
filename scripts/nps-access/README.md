# scripts/nps-access

How `src/data/access-rules.json` (60 NPS parks' entry/reservation rules, EN+DE table on
`/no-reservation`) was built, and how to refresh it monthly.

## Files

- `fetch.py` — downloads each park's `basicinfo.htm` / `fees.htm` / `permits.htm` /
  `reservations.htm` / `index.htm` pages from `nps.gov` and strips them to plain text.
- `links.py` — discovers and downloads any extra `planyourvisit` pages (sunrise, shuttle,
  lottery, etc.) the hand-curated rule list below points at via its `page_hint`.
- `spec.py` — the hand-curated rule list (`R`): one line per rule, naming the park code, the
  exact English phrase to find on the downloaded page, and the rule's scope/type/status/
  applies-to/season-year.
- `build.py` — for each rule in `spec.py`, finds the named phrase verbatim in the downloaded
  page text, extracts the surrounding sentence as the quote, and writes the final
  `access-rules.json`. **It fails loudly if a quote is not found on the page** — nothing is
  ever written from memory or guessed.

## Monthly refresh

1. `python3 fetch.py` — re-downloads the 5 standard pages for every park (cached; delete
   `/home/claude/nps/raw/*.json` first to force a re-fetch).
2. `python3 links.py` — re-downloads the extra pages `spec.py`'s `page_hint`s reference.
3. Open `spec.py` and check each `a(...)` line still describes today's NPS wording — NPS
   pages are rewritten without notice. Add, remove or edit lines here only (never edit the
   generated JSON by hand).
4. `python3 build.py` — regenerates `access-rules.json`. Check its printed `errors:` and
   `no records:` lines are empty before copying the output over `src/data/access-rules.json`.
5. Re-run the site's test suite (`src/test/accessTable1.test.ts` and the rest of
   `npx vitest run`) — the data-shape tests catch a quote losing its source URL, a park
   losing all rules, or a rule_type/status outside the known set.

## Scope

60 of the 61 reviewed US National Park Service units in `src/lib/official/usParks.ts`'s
`US_PARK_SLUGS` (all but none — see note below on the one code that covers two slugs).
`kings-canyon-national-park` and `sequoia-national-park` are one NPS administrative unit
(`seki`) and share one set of rules; `padre-island-national-seashore` is a National Seashore,
not a national park, and is rendered as a separate note rather than a table row (both handled
in `src/lib/data/accessRules.ts`, not in this data file).
