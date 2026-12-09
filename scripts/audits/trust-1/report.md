# trust-1 — real contact details and an institutional About/Contact

## Summary of changes

### 1. Placeholder email
`CONTACT_EMAIL` in `src/config/site.ts` was already the real, registered address
(`info@wildparkroutes.com` — comment: "Confirmed Google Workspace address for public enquiries"), not
a placeholder as the task's framing assumed. A repo-wide grep (including `src/data`, `src/lib/i18n`
dictionaries, and `scripts/`, excluding cached web-scrape fixtures under `discovery-cache`) found no
`PLACEHOLDER` string and no leftover `@minialife.com`-domain email left anywhere. Two files bypassed
the single-source constant and were fixed:
- `src/lib/contact.ts` — a stale comment calling the address "placeholder until the owner confirms it"
  was corrected (the address itself was never wrong, only the comment).
- `src/routes/privacy.tsx` — the body text hardcoded the literal string `info@wildparkroutes.com`
  instead of importing `CONTACT_EMAIL`; switched to the constant (same rendered text, now single-sourced).

No other file (mailto link, JSON-LD, de/fr phrase table, `src/data/*`) needed a change — they already
read from `CONTACT_EMAIL` or didn't mention a contact address.

### 2. /about — rewritten as an institutional page
`src/routes/about.tsx` was fully rewritten to the task's exact section list: What WildParkRoutes is;
What we cover (real counts from `getSiteCounts()` and `COUNTRY_DIRECTORY.length` — never hardcoded,
with a static fallback sentence if the server count fetch fails); Where our information comes from
(links `/data-sources`, names only official park-service data / NASA POWER / OpenStreetMap, states no
NPS/park-authority affiliation); How the site is funded (links `/affiliate-disclosure`); How we keep
information current (no promised update cadence); Corrections (mailto, `subject=Correction`). A
`Last reviewed: December 9, 2026` line renders from an `ABOUT_LAST_REVIEWED` constant. Everything not
on this list from the old page — team mentions, "how it works" steps, curated trip-essentials, any
claim not in the task's FACTS TO USE — was removed.

### 3. /contact — rewritten
`src/routes/contact.tsx` keeps its existing save-to-database form (one already existed, so per the
task's own rule no form was added or removed) but the surrounding text now states only: the email,
what to write about (corrections, partnerships, press), and the honest expectation "We read every
message; replies can take several days." Removed: a previously-stated "based in the United States"
sentence (not on the approved facts list — see the Impressum section below for why this matters) and
a response-time promise that didn't match what the code guarantees.

### 4. Organization JSON-LD
`organizationJsonLd()` in `src/lib/seo/siteJsonLd.ts` gained a `contactPoint` field
(`{"@type": "ContactPoint", email: CONTACT_EMAIL, contactType: "customer support"}`) alongside the
existing flat `email`. No `address`, `sameAs` beyond what was already configured, `aggregateRating` or
other unverified field was added. This is the one JSON-LD exempted from the task's byte-identical rule;
every other page family's JSON-LD is untouched (see Tests and proof below).

### 5. German/French routes for About and Contact
- **About** already has a German route (`de.about.tsx`, reusing the same `AboutPage` component as the
  English route). It had no `loader`, so the German page previously rendered with no loader data at
  all; it now calls the English route's loader (`loader: () => en.loader()`) so the "What we cover"
  counts render on the German page too. All new section headings and body text were added to
  `src/lib/i18n/phrases.de.ts` (purely additive — see Tests and proof) and verified to translate.
  **About has no French route** — there is no `fr.about.tsx` in the repository, so this stays
  English-only; nothing was added.
- **Contact has neither a German nor a French route** (`de.contact.tsx`/`fr.contact.tsx` do not exist).
  It stays English-only. Stating this explicitly per the task's rule 5.

### 6. Legal-notice / Impressum report
See the report below (unchanged from the original read-only audit) — report-only, nothing in the
codebase changed for it.

### 7. Hygiene fix
`scripts/audits/internal-links-1/extract.test.ts` — the earlier internal-links-1 audit script —
matches vitest's default test-file glob and was silently running (and rewriting its own CSV/JSON
output) on every bare `vitest run`. Two fixes were tried and rejected: a `vite.config.ts` test-exclude
override caused an unrelated, severe blow-up in test discovery (1286 files / 12700 tests instead of the
normal ~130/~925); renaming the file away from `*.test.ts` made vitest refuse to run it even via an
explicit path argument. The working fix: the test body is now wrapped in
`describe.skipIf(!process.env.RUN_EXTRACT)`, matching this repo's own existing convention for
scratch/audit tests (`UX_DUMP_DIR` in `src/test/ux/dumpFamilies.test.ts`). A bare `vitest run` now
skips it (confirmed: zero file-side-effects, `git status` clean for that folder after a full run);
`RUN_EXTRACT=1 npx vitest run scripts/audits/internal-links-1/extract.test.ts` still runs it on purpose.

## Tests and proof

- `npx tsc --noEmit`: clean.
- `npx vitest run` (default suite, both plain and with `TZ=UTC` / `TZ=Europe/Istanbul`): 927 passed, 5
  skipped (the pre-existing `UX_DUMP_DIR`-gated dumps plus this branch's now-self-skipping
  `extract.test.ts`), 0 failed, in all three timezone configurations.
  - New/updated tests: `src/test/trust1.test.ts` (no `PLACEHOLDER` string anywhere; no
    `@minialife.com`-domain email anywhere; the branch's changed-file list is limited to About,
    Contact, the sitewide Organization JSON-LD, and this audit's own hygiene/report files; the
    `phrases.de.ts` diff is purely additive; the `privacy.tsx` diff never touches
    head/canonical/robots/hreflang/JSON-LD), `src/lib/aboutPage.test.ts` (rewritten: no hardcoded
    counts, no forbidden claims — editorial team/founder/award/testimonial/based-in/etc., links to
    `/data-sources` and `/affiliate-disclosure`, states no NPS affiliation, mailto Correction subject,
    `Last reviewed` from a constant, new headings translate on `/de`), `src/lib/seo/siteJsonLd.test.ts`
    (new: `contactPoint` carries the configured email, and no unverified `address`/`telephone`/
    `aggregateRating`/`foundingDate`/`legalName` was added).
  - `src/test/linkGraph.test.ts`, `src/test/seoInvariants.test.ts`, `src/test/legacyRedirects.test.ts`:
    re-run explicitly, all passing — these build head()/JSON-LD/sitemap membership for every other page
    family (place, fly-and-drive, rv-camping, no-reservation, corridor, loop, area best-time) across
    en/de/fr from repo data, and none of this branch's files are among their inputs, so byte-identity
    for every family other than About/Contact/the sitewide Organization JSON-LD is proven both by these
    tests passing unmodified and by the file-scope check in `trust1.test.ts`.
- Build size delta (gzip, `vite build --mode production`, origin/main in a worktree vs. this branch):
  total client JS 1,038,652 → 1,039,153 bytes (+501 B, +0.05%); index chunk 493,549 → 494,257 bytes
  (+708 B) — the new About page copy and the JSON-LD `contactPoint` field.
- Screenshots of `/about` and `/contact` at 375 px and 1280 px: both render cleanly, no overflow, no
  layout regressions; the Footer's full A–Z country list and single-column static-page layout are
  unaffected.

---

# trust-1 — legal-notice / Impressum check (report only; nothing in the codebase was changed for this)

This is a read-only inventory of what the site currently states about who operates it, for the owner
to review with a lawyer. It is not legal advice and draws no conclusion about what the site is
required to show — it only reports what exists in the repository today, and where.

## Does a legal-notice / Impressum page exist for German visitors?

**No.** Searched the whole repository (route files, components, the German phrase tables, the
legacy-URL redirect map in `src/lib/seo/legacy.ts`, and `STATIC_PATHS` in `sitemap.server.ts`) for
"Impressum", "legal notice", "data controller", "Datenschutzbeauftragter" and "verantwortlich" —
zero matches anywhere except this report. There is no `/impressum` or `/de/impressum` route, and no
redirect rule even acknowledges that address: a visitor or crawler requesting `/impressum` today gets
whatever the site's generic 404 behaviour is, not a redirect to an existing page.

## Where operator identity is currently stated on the site

- **`src/config/site.ts`** (the single source of truth for site identity): `BRAND_NAME =
  "WildParkRoutes"` — a brand/trade name only. No registered legal entity name (no "LLC", "Inc.",
  "GmbH" or similar suffix anywhere in the repo), no registration or VAT number, no registered or
  postal address, no phone number.
- **Footer** (`Footer.tsx`, every page): `© {year} WildParkRoutes. All rights reserved.` — again the
  brand name only, no legal suffix.
- **Privacy Policy** (`privacy.tsx`) and **Terms of Use** (`terms.tsx`): both open with "WildParkRoutes
  ('we,' 'us,' or 'our') operates wildparkroutes.com and related pages" — this is the closest thing to
  an "operator" statement on the site, and it names only the brand, not a legal entity or address.
- **Terms of Use → "Governing law"**: "These Terms are governed by the laws of the United States,
  without regard to conflict of law principles." This is the *only* jurisdiction-type statement found
  anywhere in the repository. It is a choice-of-law clause, not a statement of where the operator is
  legally established, registered, or physically located — the two are not the same thing, and this
  audit found nothing elsewhere that states the latter. (A sentence that *did* say "based in the
  United States" existed on the old `/contact` page before this branch's rewrite; it was removed in
  this same branch because it wasn't on the task's approved facts list — see `report.md` in this same
  folder's parent PR description. Flagging its removal here too, since it's directly relevant to this
  question: the only other "US" hint on the site is now gone, leaving just the Terms' choice-of-law
  line.)
- **About** (`about.tsx`, this branch) and **Contact** (`contact.tsx`, this branch): deliberately say
  nothing about legal identity, address or jurisdiction, per this task's own instruction to state only
  verified facts.
- **Organization JSON-LD** (`siteJsonLd.ts`): name ("WildParkRoutes"), url, logo, email, contactPoint.
  No `address`, no `foundingDate`, no legal-entity-type field. (Schema.org's `Organization` type does
  support a `legalName` distinct from the trade `name`, and a `foundingLocation`/`address` — none of
  these are populated here, and this task's own hard rule says not to add anything unverified, so none
  were added.)

## Does Privacy or Terms mention a data controller?

**No**, in the GDPR sense of that term. Searched both files for "controller", "data controller" and
the German equivalents — no matches. Both documents use the informal "we/us/our" framing throughout
(e.g. Privacy: *"WildParkRoutes ('we,' 'us,' or 'our') operates wildparkroutes.com... This policy
applies to visitors of the Site."*) and never name a specific legal entity as the party responsible
for processing personal data, nor give a postal address or a data-protection contact distinct from the
general `/contact` page.

## Summary for the owner

As committed today, the site:
- Has no Impressum / legal-notice page in any language.
- Never states a registered legal entity name, company/VAT number, or postal address anywhere (code,
  footer, legal pages, or structured data).
- States a choice-of-law (US) in the Terms, but nothing that identifies *who* the operator legally is
  or where they are registered/located.
- Does not name a GDPR data controller in the Privacy Policy.

Whether any of this is required depends on the operator's actual legal structure, where visitors are
located, and applicable law (e.g. the EU's TMG/DSA-style Impressum duty for German-facing commercial
sites, and GDPR's controller-identification requirement) — that determination needs the owner and a
lawyer, not this audit. This report only establishes the current, verifiable state of the repository
so that conversation can start from facts.
