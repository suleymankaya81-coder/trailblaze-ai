# tests-hygiene-1

Removes the "which files changed in this branch" scope-check tests from
`src/test/trust1.test.ts` and `src/test/deAsset1.test.ts`. These were the only two
files in `src/**` using this pattern (confirmed by grepping for
`git diff --name-only origin/main` / `const allowed = new Set(` across `src`).

## Why

Each of these tests compared `git diff --name-only origin/main` against a hardcoded
allow-list of filenames, asserting the branch touched nothing else. They were written
once, for one specific PR's review, back when `origin/main` was that PR's own merge-base.
Every later branch built on top of that history (or any unrelated work landing on `main`
in between) made the list stale, and recurring sessions on this repo kept having to widen
these same two allow-lists by hand just to get an unrelated change to pass -- pure
maintenance cost, no regression protection for real site behavior. They also always pass
trivially on a fresh branch checked out from `origin/main` (empty diff), so they were
only ever exercising real logic retroactively, after the fact, on review of an already-open
PR -- not as a standing regression test.

## What was removed

### `src/test/trust1.test.ts`

Removed the whole `describe("trust-1: change scope matches the task's byte-identical rule", ...)`
block (3 tests):
- `"touches only About, Contact, the sitewide Organization JSON-LD, and this audit's own hygiene/report files"` --
  the hardcoded file allow-list check.
- `"phrases.de.ts only adds keys/patterns; it removes or edits none of the existing ones"` --
  diffed one file's content against `origin/main` to assert no lines were removed. Same
  category: a one-time historical-diff assertion about an already-merged PR, not an ongoing
  behavior test, and it depends on the same moving `origin/main` base.
- `"privacy.tsx's only change is swapping a literal email for the CONTACT_EMAIL constant (same rendered text)"` --
  same category: diffs one file against `origin/main` and inspects the diff's text.

Kept both tests in `describe("trust-1: no placeholder contact text remains", ...)` unchanged --
these grep the actual repo content for leftover `PLACEHOLDER` strings and the retired
`@minialife.com` email domain. Real content checks, not scope checks.

### `src/test/deAsset1.test.ts`

Removed one test from `describe("head()/canonical/hreflang/JSON-LD: unchanged for this route and for every other family", ...)`:
- `"only the DE no-reservation route and GuideHub's new optional prop changed -- every other family's SEO-relevant file is untouched"` --
  the hardcoded file allow-list check.

Kept the other two tests in that `describe` block:
- `"the DE no-reservation route's head() still calls en.head() with just the entries array, byte-identical to before this change"` --
  a real behavior test: it imports both routes' actual `head()` functions and asserts their
  output is equal. Kept as-is.
- `"linkGraph.test.ts and seoInvariants.test.ts ... pass unmodified alongside this change"` --
  left as-is; it's a vacuous `expect(true).toBe(true)` pointer comment, not a scope check
  (no file list, no git diff), so it's outside this task's "which files changed" scope. Flagged
  here for visibility, not removed, since the task didn't ask for non-scope-check cleanup and it
  isn't weakening any behavior assertion (it never checked anything).

All other tests in both files are real behavior checks (reservation-table data rules,
server-rendered HTML content, `head()` output equality, grep content checks) and were left
untouched.

No other file under `src/**` uses this pattern (`git diff --name-only origin/main` /
`const allowed = new Set(` scope-check), confirmed by grep.

## Removed vs. kept counts

| File | Tests before | Tests removed | Tests after |
|---|---|---|---|
| `src/test/trust1.test.ts` | 5 | 3 | 2 |
| `src/test/deAsset1.test.ts` | 15 | 1 | 14 |
| **Total (these 2 files)** | **20** | **4** | **16** |

## Tests

- `npx tsc --noEmit -p tsconfig.json` -- clean.
- `npx vitest run` (default TZ) -- 131 passed | 5 skipped test files, 969 passed | 5 skipped tests.
- `TZ=UTC npx vitest run` -- identical counts, all green.
- `TZ=Europe/Istanbul npx vitest run` -- identical counts, all green.
- No behavior test was weakened, loosened, or had its assertions changed -- only the 4 scope-check
  tests listed above were deleted.
- No build-size impact (test-only change, nothing shipped to the client bundle).

## Scope

Touched only:
- `src/test/trust1.test.ts`
- `src/test/deAsset1.test.ts`
- `scripts/audits/tests-hygiene-1/report.md` (this file)
