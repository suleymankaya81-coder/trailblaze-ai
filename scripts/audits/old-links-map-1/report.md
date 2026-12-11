# old-links-map-1 — authority-host redirect fix (legacy.ts + its test only)

## What changed

`src/lib/seo/authorityTarget()` had one bug and no country-code gaps worth filling:

1. **Bug fixed**: `/index.html` and `/index.htm` (the archive's own homepage file) fell through to the
   generic `.html?/.htm/.asp → /destinations` rule like any other page, instead of landing on our real
   homepage. Added one precise, case-insensitive check (`/^\/index\.html?$/i`) ahead of everything else in
   the function, so it never interacts with the `AUTHORITY_COUNTRY` lookup, the `/eu/...` check or the
   generic fallback. A nested or differently-named "index" page (`/eu/index.html`, `/index2.html`) still
   correctly falls to `/destinations` — only the exact archive homepage file is special-cased.
2. **Country mappings — none added.** See "Why no country mappings were added" below: all four named codes,
   and every other archive-verified code found in the repo's own data, were checked against real published
   data and none qualify today.

No other file was touched except the two tests this change needed (see "Tests" below).

## Table: old path → final URL → in sitemap?

| Old path | Final URL | In sitemap? |
|---|---|---|
| `/index.html` | `/` | yes (`STATIC_PATHS`, `pages` sitemap child, with hreflang alternates) |
| `/index.htm` | `/` | yes (same) |
| `/af/zimb.htm` | `/destinations` (unchanged — see below) | yes (`STATIC_PATHS`, `pages` sitemap child) |
| `/af/zamb.htm` | `/destinations` (unchanged) | yes (same) |
| `/af/ugan.htm` | `/destinations` (unchanged) | yes (same) |
| `/in/in.htm` | `/destinations` (unchanged) | yes (same) |
| `/af/af.htm`, `/as/as.htm`, `/me/me.htm` | `/destinations` (unchanged, kept as instructed) | yes (same) |

Every row is confirmed one 301 hop ending in 200, via `legacyRedirects.test.ts`'s `resolveUrl`/`hops()`
harness (the same end-to-end mechanism the 38-entry Great Smoky Mountains redirect table is checked with) —
not just the unit-level `authorityTarget()` call.

## Why no country mappings were added

The task's own rule: map a code only if a live country page exists (published places > 0). Checked
`src/data/destination-geo.json` directly — the full list of country codes with at least one published place
today is:

```
al, at, au, ba, be, bg, ca, ch, cy, cz, de, dk, ee, es, fi, fr, gb, gr, hr, hu, ie, is, it,
lt, lu, lv, me, mk, mt, nl, no, nz, pl, pt, ro, rs, se, si, sk, us
```

**Zimbabwe (`zw`), Zambia (`zm`), Uganda (`ug`) and India (`in`) are not in this list — zero published
places for any of them.** None of `src/lib/routes/paths.ts`'s `COUNTRIES` registry, `countryDirectory.ts`'s
`COUNTRY_DIRECTORY`, or `destination-geo.json` has an entry for any of the four, so there is no
`/destinations/<cc>` page for any of them to redirect to — only the generic `/destinations` hub exists,
which is exactly what all four already resolve to today via the existing `/^\/(af|as|au|...|in|...)(\/|$)/`
regional fallback. No code change was needed or made for these four; they were left exactly as they were,
and a test now pins that behavior (see "Tests") so a future change can't silently invent a country page for
them.

This holds regardless of the cited archive evidence (Ahrefs anchors / an archived Wikipedia copy /
"Oeganda") — that evidence establishes the *old* page existed and roughly what it was about, not that our
site has a country page to send it to today. Per the task's own rule, evidence of the old page is not
license to guess a target that doesn't exist.

**Checked the repo's own archive data for further verified codes**, per the task's instruction:
`scripts/content-pipeline/claude-handoff/*/authority-country-links.json` /
`evidence/authority-recovery-*.json` (the same evidence files `AUTHORITY_COUNTRY` was itself built from).
They cover only European codes already in `AUTHORITY_COUNTRY` (`hr, hu, lv, lt, pl, ro, si, ee`) via a
`rest-europe` handoff folder; there is no `africa` or `asia` handoff folder and no other file in the repo
with archive evidence for any African or Asian authority-site code. **No further codes qualified**, so none
were added.

## Tests

- `src/lib/seo/legacy.test.ts` (unit level, `authorityTarget()` directly):
  - Updated the one assertion that encoded the bug (`/index.html` → `/destinations`) to the fixed behavior
    (`/index.html` → `/`), and added `/index.htm`, mixed case, `onAuthorityHost: true`, and the "not actually
    the homepage" negative cases (`/eu/index.html`, `/index2.html` still → `/destinations`).
  - Added one explicit test that `/af/zimb.htm`, `/af/zamb.htm`, `/af/ugan.htm`, `/in/in.htm` all still
    resolve to `/destinations` (locks in "no mapping added", not just "nothing crashed").
  - Kept (and extended slightly) the existing generic `.htm`/`.asp` → `/destinations` coverage, including
    `/af/af.htm`, `/as/as.htm`, `/me/me.htm` (told to keep these) and a plain `.asp` path.
- `src/test/legacyRedirects.test.ts` (end-to-end, `resolveUrl`/`hops()` — the same harness the existing
  38-entry Great Smoky Mountains table is checked with, so a non-existent target would fail the test exactly
  the way it already does there): added one test asserting `/index.html`, `/index.htm` and `/INDEX.HTML`
  each resolve in exactly one 301 hop to `200` at `/`, and one test asserting the four declined codes each
  resolve in exactly one 301 hop to `200` at `/destinations`.
- **The existing 38-entry Great Smoky Mountains redirect-count assertion is unchanged, and still 38** —
  this task doesn't touch the `REDIRECTS` table at all (its changes are entirely inside `authorityTarget()`,
  a separate mechanism), so there was nothing to recount.
- **No new scope/allow-list test was added.** Two *existing* hardcoded "this branch's changed-file list"
  allowlist tests (`src/test/trust1.test.ts`, `src/test/deAsset1.test.ts` — both pre-existing, unrelated to
  this task, and already carrying similar one-line additions from several other unrelated branches merged
  since) needed one line each added (`src/lib/seo/legacy.test.ts`) purely because this branch's own diff
  against `origin/main` now includes that file; this is a mechanical, incidental consequence of those tests'
  existing design, not a new test of that kind.
- `npx tsc --noEmit`: clean.
- `npx vitest run` (default, `TZ=UTC`, `TZ=Europe/Istanbul`): all passing, 0 failures.
- Build size delta (gzip, `vite build --mode production`, vs. origin/main in a worktree): **0 bytes** —
  total and index-chunk sizes identical byte-for-byte. `legacy.ts` is server-only code; no client bundle
  growth, as expected.

## Scope

Touched exactly: `src/lib/seo/legacy.ts` (the fix), `src/lib/seo/legacy.test.ts` (its unit test),
`src/test/legacyRedirects.test.ts` (the end-to-end redirect test this task names), and the two incidental
allowlist-test lines above. Nothing else.
