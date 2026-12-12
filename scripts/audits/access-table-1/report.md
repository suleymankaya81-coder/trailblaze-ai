# access-table-1

Replaces the hand-written 6-park reservation table on `/no-reservation` (English and German) with a
data-driven entry/reservation rules table for all 60 NPS-reviewed US national parks, built from the
attached `access-rules.json` pack. No new indexable URLs; `families.ts` eligibility, the sitemap and
redirects are untouched.

## What changed

- **Data**: `access-rules.json` copied verbatim to `src/data/access-rules.json`; `fetch.py`, `links.py`,
  `spec.py`, `build.py` copied verbatim to `scripts/nps-access/`, plus a new `scripts/nps-access/README.md`
  with monthly-refresh steps. No quote, status or URL was hand-edited.
- **New code**: `src/lib/data/accessRules.ts` (types, short-label/season-footnote logic, the pure
  `buildAccessSections` builder — browser-safe, no FS/DB access), `accessRules.server.ts` (the one place
  that imports the raw JSON), `accessRules.functions.ts` (the server function combining it with published
  names), `AccessTable.tsx` (EN) and `AccessTableDE.tsx` (DE).
- **Removed**: the old 6-park mechanism it replaces — `reservationOverview.ts`, `reservationOverview.functions.ts`,
  `ReservationOverviewDE.tsx`, and its test file `src/test/deAsset1.test.ts` (every test in it covered the
  deleted component; the new behavior is tested in `src/test/accessTable1.test.ts`). `parkFacts.test.ts`'s
  importer-allowlist for `parkFacts.server.ts` was updated to drop the deleted file.
- **Routes**: `no-reservation.index.tsx`'s loader now fetches `{entries, accessTable}` instead of a bare
  entries array; `de.no-reservation.index.tsx` now simply reuses `en.loader()`'s result wholesale (same
  data, `AccessTableDE` renders it instead of `AccessTable`) — this is simpler than before, since both
  languages need the exact same table data.
- **SEO**: `HUB_SEO.noReservation`'s description now leads with a candidate mentioning "60 national parks,
  official NPS sources" (153/160 chars); title and H1 intent unchanged, as asked.

## Section counts (matches the task's own park lists exactly)

| Section | Count | Parks (NPS code) |
|---|---|---|
| 1. Reservation, timed entry or parking tag needed | 4 | cave (Carlsbad Caverns), grsm (Great Smoky Mountains), hale (Haleakalā), romo (Rocky Mountain) |
| 2. NPS pages disagree | 1 | glac (Glacier) — both quotes + both sources shown directly, plus "Check the official NPS page before you go." |
| 3. NPS states no reservation is needed to enter | 25 | acad, arch, bibe, blca, brca, cany, crla, deva, gaar, jeff, grca, grte, grsa, jotr, kefj, seki, lavo, meve, mora, pinn, thro, whsa, yell, yose, zion |
| 4. Not stated on the pages we read | 29 | badl, bisc, care, chis, cong, cuva, dena, drto, ever, glba, grba, gumo, havo, hosp, indu, isro, katm, lacl, maca, neri, noca, olym, pefo, redw, sagu, shen, voya, wica, wrst |
| Seashore note (not a national park) | 1 | pais (Padre Island) — shown as a sentence below the table, never a row |
| **Total parks in the file** | **60** | 61 place slugs (seki = 2 slugs) |

## How slugs map to place pages

- The file's own `slugs` field maps every `nps_code` to our place slugs directly, **except one gap I
  found**: it lists only `kings-canyon-national-park` for `seki`, not `sequoia-national-park` — the file's
  own `fetch.py`/`CODES` dict never had a `"sequoia-national-park": "seki"` entry, so `build.py` never
  produced it. Per the task's own instruction, this is handled in code (`EXTRA_SLUGS` in `accessRules.ts`),
  not by hand-editing the JSON: the Kings Canyon / Sequoia row links both place pages. I did not find any
  other missing or extra slug — the full 61-slug set the file (with this one addition) produces is an exact
  match for `src/lib/official/usParks.ts`'s `US_PARK_SLUGS`, verified by a test.
- A park's name links to its place page only when that slug is published (the same
  `loadPublishedRows()`-derived name map the mechanism it replaces already used); otherwise it renders as
  plain text (a humanized slug). **This sandbox has no live database access**, so I cannot report the real,
  current list of unpublished slugs among the 61. As an offline proxy, all 61 slugs exist in
  `src/data/destination-geo.json` (the repo's own offline mirror of published rows used by the test suite),
  which suggests none would currently render as plain text — but that file is not the live `status`
  column, so this is an approximation, not a guarantee.

## Data issues noticed (not edited — reported here, per the task's instruction)

1. **Missing `sequoia-national-park` slug mapping**, described above — worked around in code.
2. **A second, separate NPS-rules effort already exists on `main`, unreviewed and unused.** The latest
   commit on `origin/main` before this branch (`89c9d315`, "Add staging table for official NPS entry and
   reservation rules; batch 1") added a DB staging table `official_access_rules` (migration 0039) with 21
   of 61 parks collected so far, explicitly marked unreviewed and read by no page
   (`scripts/audits/access-data-1/AGENTS.md`: *"no page reads it... rows must be official wording and
   owner-reviewed before display"*). That is a different pipeline (DB staging + owner review, partial
   coverage) from this task's (a complete, repo-committed JSON file feeding a live page now). I did not
   touch it or the DB. **Flagging for the owner**: there are now two independent efforts toward the same
   goal (official NPS entry/reservation rules on the site) using different mechanisms and different
   coverage — worth reconciling so a future refresh doesn't maintain both.
3. **Fixed (access-table-1-fix): `grca`'s (Grand Canyon) stored `not_required` quote ran on into
   unrelated page text** — `"Grand Canyon National Park does not require reservations for entry at this
   time Paying with Cash Park Entrance Stations Do Not Accept Cash."` — because `spec.py`'s phrase for
   `grca` had no `=` exact-match prefix, so `build.py`'s sentence-boundary heuristic kept extending past
   the intended sentence into the next, unrelated one. Both the stored quote and `spec.py`'s phrase are
   now `"Grand Canyon National Park does not require reservations for entry at this time"` (an `=`-exact
   phrase in `spec.py`, so a future rebuild reproduces exactly this, not the run-on); `source_url`, `status`
   and every other field are unchanged. Added a data-shape test (`no quote is longer than 300 characters`,
   with a deliberately empty exceptions list) so a future run-on from the same heuristic fails loudly
   instead of being silently accepted.
4. **Applies-to labels (e.g. "Half Dome", "Hiking and backcountry camping") are not translated on the
   German page** — only the surrounding sentence, status words and the NPS quotes' framing are localized;
   these short category phrases, sourced from `spec.py`, stay in English on `/de/no-reservation` to avoid
   mistranslating 34 distinct short phrases without review. Flagging as a scope simplification, not an
   oversight.

## Tests

New file `src/test/accessTable1.test.ts` (21 tests, including the access-table-1-fix addition below),
behavior only, no file-list/scope checks:
- **Data shape**: every quoted rule has an `https://www.nps.gov` source; `none_listed` rules have neither
  quote nor source; `not_required`/`required` rules always have a quote; conflict rows come in pairs
  (Glacier only); every `rule_type`/`status` is in the known set; the full 61-slug set matches
  `US_PARK_SLUGS` exactly; **(access-table-1-fix)** no quote exceeds 300 characters, with a deliberately
  empty exceptions list (the longest real quote today is 228 characters).
- **Season-footnote heuristic**: `isSeasonalQuote`/`seasonNoteFor` unit tests (a calendar season or month
  range is seasonal; a daily clock-time window, e.g. Haleakalā's 3–7 a.m., is not).
- **Classification**: required/conflicting/notRequired/noneListed counts and membership match the table
  above; Padre Island is the seashore note and never in any of the 4 sections; Kings Canyon/Sequoia render
  as one row linking both pages; an unpublished slug renders as plain text, never a link.
- **Rendering**: the none-listed section's own written text (outside quoted NPS wording, which may
  legitimately use these words for a different, correctly-sourced sub-item like Wrangell-St Elias's
  backcountry permits) never contains "no reservation" / "not required" (EN) or "keine Reservierung" /
  "nicht erforderlich" (DE) or "gerekmiyor"; Glacier's row shows both quotes, both `nps.gov` links and the
  exact sentence "Check the official NPS page before you go." (DE: "Vor der Reise die offizielle NPS-Seite
  prüfen."); Padre Island is never a table row (`data-access-row="pais"` absent) in either language; empty
  sections render nothing.

Also updated: `src/test/fixtures/ux/families/az-nores-en.json` (the one captured-live-loader-data fixture
targeting the `/no-reservation/` hub route) — its `loaderData` was a bare `HubEntry[]` array, which the
route now wraps as `{entries, accessTable}`; regenerated the `accessTable` half from the real data file so
the fixture stays a faithful "what the live route would now return" snapshot, same convention the existing
`.json` fixtures already use.

- `npx tsc --noEmit` — clean.
- `npx vitest run` (default) — 131 passed | 5 skipped test files, **980 passed | 5 skipped tests**.
- `TZ=UTC npx vitest run` / `TZ=Europe/Istanbul npx vitest run` — identical counts, all green.
- `src/test/seoInvariants.test.ts` and `src/test/linkGraph.test.ts` — unmodified, both pass (zero
  violations; every emitted URL still resolves).

## Bundle size (gzip, vs. `origin/main` in a worktree)

| | Before | After | Delta |
|---|---|---|---|
| Total client JS | 1,046,474 B | 1,049,897 B | **+3,423 B (≈3.3 KB)** |
| `index-*.js` chunk | 497,458 B | 499,637 B | +2,179 B |

Well under the +10 KB gzip budget. Confirmed the raw `access-rules.json` (60 KB) never reaches the client:
`grep`-ing every file in `.output/public/assets/*.js` for `access-rules`, `accessRules`, `nps_code` or
`KNOWN_RULE_TYPES` found nothing — the file is read only by `accessRules.server.ts`, imported only by
`accessRules.functions.ts` (a server function handler), the same pattern `parkFacts.server.ts` and
`airports.server.ts` already use; only the trimmed per-render `AccessSections` view crosses into the page.

## Screenshots (by description — no browser available in this sandbox)

**EN `/no-reservation`**, below the existing "Find a guide" search/intro: a new "Entry & reservation rules
for 60 US national parks" section. Two sentences of intro text ("This table shows the entry, timed-entry,
parking and permit rules... Rules change; every row links to the official NPS page and shows the date we
checked."), then four sub-headed tables in order — "Reservation, timed entry or parking tag needed (4)",
"NPS pages disagree (1)" (Glacier's row shows two stacked quotes with their own `nps.gov` links and the
warning sentence, no single label), "NPS states no reservation is needed to enter (25)", "Not stated on
the NPS pages we read — check before you go (29)" — each row: park name (linked when published), a short
entry-rule label with a "Show NPS wording" `<details>` toggle, compact Activities and Camping/backcountry
columns, and an Official source column with a host link and "checked 12 Dec 2026". Below the four tables,
one sentence noting Padre Island National Seashore is not in the table.

**DE `/de/no-reservation`**: byte-for-byte the same data, same layout, under "Einreise- und
Reservierungsregeln für 60 US-Nationalparks", German section headings and column labels ("Einreiseregel",
"Aktivitäten mit eigener Genehmigung/Ticket", "Camping / Backcountry", "Offizielle Quelle"), the `<details>`
toggle reads "NPS-Originaltext anzeigen (Englisch)" and the quotes themselves stay in English inside it.

## Scope

Touched: `src/data/access-rules.json` (new), `scripts/nps-access/*` (new), `src/lib/data/accessRules.ts`,
`accessRules.server.ts`, `accessRules.functions.ts` (new), `src/components/guides/AccessTable.tsx`,
`AccessTableDE.tsx` (new), `src/routes/no-reservation.index.tsx`, `src/routes/de.no-reservation.index.tsx`,
`src/lib/seo/hubSeo.ts`, `AGENTS.md` (one new bullet), `src/test/accessTable1.test.ts` (new),
`src/test/fixtures/ux/families/az-nores-en.json`, `src/lib/data/parkFacts.test.ts` (importer-list update).
Removed: `src/lib/data/reservationOverview.ts`, `reservationOverview.functions.ts`,
`src/components/guides/ReservationOverviewDE.tsx`, `src/test/deAsset1.test.ts`.
`families.ts`, the sitemap, and redirects were not touched.

## access-table-1-fix2: season year in the label, slug-counted total, DE applies_to translation

1. **Season visible in the row.** The short entry-rule label (and every activity/camping line that has its
   own `season_year`) now carries the year: `"Not required in 2026"` when `status` is `not_required`,
   `"Timed entry reservation (2026 season)"` otherwise (DE: `"Nicht erforderlich in 2026"` /
   `"Zeitfenster-Reservierung (Saison 2026)"`). A row with `season_year: null` gets no suffix. The existing
   season footnote inside the `<details>` block ("NPS page names season 2026; 2027 dates may not be
   published yet." / "Year not stated on the NPS page") is unchanged — this adds the year to the visible
   short label too, it doesn't replace the footnote. New pure function `yearSuffixFor()` in
   `accessRules.ts`; applied in `AccessTable.tsx`/`AccessTableDE.tsx`'s entry and activity cells.
2. **Heading/intro count fixed to count slugs, not rows.** Was `sections.required.length + ... = 59` (one
   row per NPS unit); now `totalParkSlugs()` sums `places.length` per row across the 4 national-park
   sections (excluding the seashore), giving **60** — Kings Canyon and Sequoia count as 2, derived from the
   data every render, never hard-coded.
3. **German `applies_to` translations.** All 41 distinct `applies_to` values in `access-rules.json` are
   now translated via a map in `AccessTableDE.tsx` (`APPLIES_TO_DE`), kept in code, never in the JSON. 5
   are deliberately left as English fallbacks — the ones that are *entirely* a named feature with nothing
   generic to translate (`Angels Landing`, `Cadillac Summit Road`, `Carlsbad Cavern`, `Fiery Furnace`,
   `Half Dome`; exported as `APPLIES_TO_FALLBACK_EN` and asserted exactly by a test). A named feature
   embedded *inside* a longer descriptive phrase keeps its own name untouched while the rest is translated
   — e.g. `"Keys Ranch tours"` → `"Keys-Ranch-Touren"`, `"Going-to-the-Sun Road corridor, North Fork, Many
   Glacier"` → `"Going-to-the-Sun-Road-Korridor, North Fork, Many Glacier"`. This is a judgment call beyond
   the task's own short example list (which named only 4 standalone proper nouns plus 2 names that appear
   inside longer phrases); flagging it here so the owner can adjust the map if a stricter "leave the whole
   phrase in English" rule was intended for those two.
   - Also fixed an unrelated gap this surfaced: the `<details>` quote label for a park's own entry rule was
     hard-coded to the literal string `"Park entry"` instead of the rule's real `applies_to` (so, e.g.,
     Carlsbad's entry quote was mislabelled "Park entry" instead of "Carlsbad Cavern", and Grand Canyon's
     own more specific wording was lost). Now uses `rule.applies_to` directly, which also means these
     labels flow through the same DE translation map.
   - Translated the leftover English `"Search a place"` / `"Search a place or airport code"` search-box
     placeholder in `GuideHub.tsx` (via `tp()`, added to `phrases.de.ts`) — this placeholder is shared by
     every hub family (fly-and-drive, no-reservation, rv-camping), so all three now show it in German, not
     just this page.
4. **Tests** (in `src/test/accessTable1.test.ts`, 7 new, 28 total): a `yearSuffixFor` unit test; Rocky
   Mountain's and the 3 not-required-with-year parks' rendered labels show the year (EN+DE), never 2027;
   Carlsbad's label (no `season_year`) gets no suffix; the heading/intro read "60" in both languages,
   derived from `totalParkSlugs()`; every `applies_to` value either translates or is in the documented
   fallback list (exhaustive — a future untranslated value fails the test); a translated label never
   appears in English on the DE page while a fallback proper noun does.

Typecheck clean; `npx vitest run` (default, `TZ=UTC`, `TZ=Europe/Istanbul`) — all green, identical counts:
131 passed | 5 skipped test files, **987 passed | 5 skipped tests**. `phrasesIntegrity.test.ts` (guards the
German phrase table) still passes. No bundle-size re-check was requested for this follow-up; the change is
a small label/translation addition to the same client components already measured above.
