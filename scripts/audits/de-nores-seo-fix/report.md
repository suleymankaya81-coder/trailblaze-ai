# de-nores-seo-fix

Split out of PR #38 (airport-guide-1) so this small, independent fix can ship on its own.
Originally found while auditing `/airport-to-park`, but unrelated to that page.

## Problem

`/de/no-reservation` (the German version of the entry/reservation-rules hub) had two gaps:

1. **Missing from the sitemap.** `src/lib/seo/sitemap.server.ts`'s `STATIC_PATHS` listed the English
   `/no-reservation` as a bare string, but never listed `/de/no-reservation` — so it never reached the
   "pages" sitemap child, even though the route itself answers 200.
2. **Title/description silently fell back to English.** The DE route reuses the EN route's `head()` through
   `deHead()`, which rewrites canonical/hreflang to `/de/...` directly but looks up the *visible* title and
   description text in `phrases.de.ts` via `tp("de", …)`. `HUB_SEO.noReservation`'s title and description
   had no entry there, so `tp()` fell back to the unchanged English string — the canonical and hreflang
   were already correct, only the on-page/meta text was wrong.

## Fix

- Added `noReservationHubFamily(locale: "en" | "de" = "en")` to `src/lib/seo/families.ts` — the single
  eligibility source for this static hub itself (distinct from the existing per-destination
  `noReservationFamily()`), returning `/no-reservation` or `/de/no-reservation`, always indexable.
- `sitemap.server.ts`'s `STATIC_PATHS` now calls `noReservationHubFamily("en").path!` and
  `noReservationHubFamily("de").path!` instead of the old bare English string. The "pages" sitemap child
  now lists 55 URLs (54 before).
- Added two entries to `src/lib/i18n/phrases.de.ts`:
  - `"National Park Reservations & Backup Plans — WildParkRoutes"` → `"Nationalpark-Reservierungen & Alternativen – WildParkRoutes"` (59 chars)
  - `"National park reservations explained: timed-entry rules, permit lotteries, workarounds and nearby alternatives — 60 national parks, official NPS sources."` → `"Nationalpark-Reservierungen erklärt: Zeitfenster-Regeln, Permit-Lotterien, Workarounds und Alternativen in der Nähe — 60 Nationalparks, offizielle NPS-Quellen."` (159 chars)

`src/test/seoInvariants.test.ts` already builds a head tuple for the `no-reservation` family in de — this
is covered by the existing zero-violations check (title ≤60, description 70–160, DE title/description ≠
EN) with no new test needed.

**Still not fixed (unchanged, out of scope):** the same gap exists for the `/fly-and-drive` and
`/rv-camping` static hub titles/descriptions — neither has a `phrases.de.ts` entry either. Only
`/no-reservation` was in scope here.

## Tests

`npx tsc --noEmit` — clean. `npx vitest run` (default), `TZ=UTC`, `TZ=Europe/Istanbul` — all three:
**131 passed | 5 skipped test files, 987 passed | 5 skipped tests**, identical across all three timezones.

## Scope

Touched only: `src/lib/seo/families.ts` (new `noReservationHubFamily` function), `src/lib/seo/sitemap.server.ts`
(1 new static path, call site change), `src/lib/i18n/phrases.de.ts` (2 new entries). No route, component,
or data file changed.
