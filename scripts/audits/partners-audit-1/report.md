# partners-audit-1: which partner links are real

**Setup**
- Branch `partners-audit-1`, created from `origin/main` at 8d7f3373.
- facts-pilot-1 is not on main yet, so it is not part of this branch.

**Rules kept**
- No merge, no publish, no database writes, no AI calls, no service role key.
- No secret value was read or printed: only variable names, and the repo `.env` by key name.
- No affiliate link target or tracking parameter was changed or removed.
- No SEO output changed.

**Results**

| Check | Result |
|---|---|
| Typecheck | 0 errors |
| Vitest | 771 passed, 3 skipped, 0 failed; SEO invariants, link graph, sitemap, redirect and family partner-coverage tests unchanged and green |
| Python suites (content-pipeline, oceania, rest-europe, i18n, airports) | OK |
| Production build | OK |

JS versus main at the same commit (gzip level 9, same script):

| | main | partners-audit-1 | Change |
|---|---|---|---|
| Total | 1,020,970 | 1,021,231 | +261 B |
| Index | 473,296 | 473,294 | −2 B |

The partner registry is imported only by tests.

## 1. Partner inventory
See `partners.md`: every partner, its component and link builder, where the ID comes from, its class, and link counts per page family from the rendered fixtures and from the live sample.

**Main findings**
- **24 class A brands.** They have real tracking in the repo:
  - Awin publisher + advertiser IDs;
  - the Webjet affiliate code;
  - Expedia Group camrefs;
  - Viator partner IDs;
  - Travelpayouts tracked short links.
- **4 class B integrations:**
  - Viator Partner API (the key is a runtime secret; it works live);
  - Aviasales fare API (runtime token);
  - the Travelpayouts link-rewriting script;
  - the GetYourGuide widget. GetYourGuide is **inactive**: `VITE_GYG_PARTNER_ID` is not set and no widget appears in the live HTML.
- **Class C:**
  - REI gear links, which are direct links without tracking;
  - Kayak and GoRVRentals, cited as Canadian price sources;
  - official and editorial links (NPS, Recreation.gov, Parks Canada, Google Maps, Wikimedia credits, etc.).
- **Class D:**
  - Hipcamp, Glamping Hub and Arrive Outdoors: adapters with a placeholder parameter format, no program and no configured ID;
  - KOA: present only in an unused static data file.
  - "Great Campsite" does not exist anywhere in the repo.

## 2. Privacy and terms

**`src/routes/privacy.tsx`, "Third-party links and partners"**

Before:
> The Site links to third-party booking and retail partners (such as Motorhome Republic, Hipcamp, Glamping Hub, Arrive Outdoors, REI, and Viator). Some of these links are managed through affiliate networks, including Awin, …

After:
> The Site links to third-party booking and retail partners: Motorhome Republic and Airport Rentals (Webjet Group programme), Vrbo and Expedia (Expedia Group Travel Creator Program), Viator, Campspot, RoverPass, Harvest Hosts, ROCKBROS and WILDGUARDER (through Awin), and Aviasales, Airalo, EKTA, Radical Storage, Klook and Tiqets (through Travelpayouts). Some of these links are managed through affiliate networks, including Awin, which may receive the click and referral information described above in order to attribute a referral and pay a commission. Other links on the Site, such as official park pages, maps, photo credits and sources, are links to third-party sites without affiliate tracking. Once you leave …

- The list names only the A/B partners that the rendered pages actually show. Jackery, Generali, BNESIM and Outdooractive have IDs, but no sampled page renders them.
- The rest of the page (structure, sections, other wording) is unchanged.

**`src/routes/terms.tsx`**
- "(such as Motorhome Republic, Airport Rentals, Expedia, Vrbo, REI, ROCKBROS, and Viator) to complete a booking" becomes "(such as Motorhome Republic, Airport Rentals, Expedia, Vrbo, ROCKBROS, and Viator) and to other third-party sites to complete a booking". REI is removed.

**Affiliate Disclosure: unchanged, as instructed.**
- Its wording is already accurate: it lists the paid programs and says "Some buttons — for example REI gear — are ordinary direct links to brands we are not paid by."
- It does not name Hipcamp, Glamping Hub or Arrive Outdoors.

**German / French**
- There is no `/de/privacy` or `/fr/privacy` (both 404 live), and no phrase table contains these partner names. There is nothing to change in de/fr.

**Test:** `src/test/partners/privacyPartners.test.ts` renders `/privacy` and `/terms` and fails if:
- either page names a class C/D partner (Hipcamp, Glamping Hub, Arrive Outdoors, KOA, REI); or
- the privacy page names a partner that is not class A/B.

## 3. Placeholder adapters

**Why they were not removed**
- They are still imported: `index.ts` builds the adapter map.
- `track.functions.ts` (`trackAndRedirect`) looks up an adapter by the `partner` value of any stored offer row.

**What changed instead**
- All four (Hipcamp, Glamping Hub, Arrive Outdoors, REI) are marked `dormant: true`, with a comment saying no approved program exists.
- `getAffiliateAdapter` never returns a dormant adapter; it uses the pass-through fallback. Behaviour is unchanged: none of the ID variables is set, so these adapters already returned the stored URL or a homepage.
- `DORMANT_PARTNERS` is exported for the audit.
- The REI branch in `track.functions.ts` was already a plain pass-through.
- The `PARTNER_LABELS` entries in `compliance.ts` stay. They only name the destination of a click in its tooltip.

**Tests**
- `partnerLinks.test.ts` and `partnerLinksPlace.test.ts` assert:
  - the dormant list;
  - that `getAffiliateAdapter` returns the fallback for each dormant adapter and passes URLs through untouched;
  - that **no rendered page** (34 family fixtures, 10 Acadia pages, 6 place pages, en/de/fr) links to hipcamp.com, glampinghub.com, arriveoutdoors.com or koa.com;
  - that every tracked link maps to a class A/B registry entry.
- The live sample found none of these hosts either (see `partners.md`).

**AGENTS.md** (root and `src/lib/affiliates/AGENTS.md`): partners are added only with a real, approved affiliate configuration and a test that proves it.

## 4. Class C links
Per-family counts are in `partners.md`.

| Link | Where | Tracking program configured? | Decision |
|---|---|---|---|
| REI gear buttons | gear_purchase offers (DestinationPageView `OfferCta`, `LandingOfferCard`) | no (the REI adapter is dormant) | (a) keep as plain links. `LandingOfferCard` already had `nofollow noopener noreferrer`; **applied the same `nofollow`** to REI in `OfferCta` (was `noopener noreferrer`). Not marked `sponsored`, because there is no paid relationship. |
| Kayak, GoRVRentals | Canadian price-basis note on place pages | no | (a) keep: they are citations for the price averages, not offers, so rel is unchanged. **Report:** if the owner wants all commercial hosts marked, add `nofollow`. |
| Official / editorial (NPS, Recreation.gov, Parks Canada, Google Maps, Wikimedia, Wikipedia, Wikivoyage, OSM, NASA, OurAirports, paidforadvertising.com) | everywhere | not applicable | keep unchanged; not commercial. |
| Partner sites without their tracking (campspot.com, roverpass.com, harvesthosts.com reached directly) | — | Awin programs exist | 0 found in fixtures and in the live sample. |

Live sample (147 URLs, en/de/fr; see `partners.md`):
- 0 class D links and 0 REI links on any sampled page.
- The only commercial class C host is `northcoast500.com`, the North Coast 500 route's tourism site, an editorial link that is kept.
- The "Park Pass" row links to nps.gov with `sponsored nofollow` (an official link wrongly marked sponsored). It is left unchanged, because the partner-coverage snapshot counts sponsored links.

Noticed, not changed (they are class A links and the rules forbid changing them):
- `OfferCta` gives non-Awin affiliate offers (database rows for Motorhome Republic / Airport Rentals with a non-Awin network) `rel="noopener noreferrer"` without `sponsored`.
- Recommendation: add `sponsored nofollow` in a separate change; it does not alter the target or the tracking.

## 5. Camping, RV and glamping: what is monetized today

| Offer type | Monetized (class A) | Not monetized |
|---|---|---|
| RV / campervan rental | Motorhome Republic (Webjet), all 19 supported countries | — |
| Car rental | Airport Rentals (Webjet); retired car brands redirect to it | — |
| Private campgrounds / RV parks (US) | Campspot, RoverPass (Awin), on place, rv-camping, guide and trip-builder pages | outside the US: no campground partner (`countryPartners` campground list is empty) |
| Membership RV stays (US) | Harvest Hosts (Awin, promo code) | — |
| Public / NPS campgrounds | — | Recreation.gov / NPS links are official and untracked (no program exists) |
| Hotels and lodges | Expedia | — |
| Cabins / holiday homes | Vrbo | — |
| Glamping stays | Vrbo and Expedia **search results** (labelled as such) on US glamping guides | Hipcamp and Glamping Hub: no program, dormant; no dedicated glamping marketplace is monetized |
| Camping gear | ROCKBROS, WILDGUARDER (Awin) | REI (plain links) |

No partner was added.

## Decisions (defaults applied)

1. **Dormant adapters are kept, not deleted.** Default: keep them dormant, because stored offer rows may still name these partners. Deleting them is safe only after confirming no DB offer row has `partner` in (hipcamp, glamping_hub, arrive_outdoors). This audit did no database reads.
2. **REI rel:** `nofollow` without `sponsored` (no paid relationship).
3. **Kayak / GoRVRentals:** rel unchanged (they are citations).
4. **Park Pass (nps.gov) link marked `sponsored`, and Motorhome Republic DB-row links without `sponsored`:** default is to leave both unchanged in this branch. Recommendation: one follow-up change that fixes both rel values and updates the coverage snapshot in the same commit.

## Limitations
- The live sample is one URL per child sitemap plus fixed pages, read from server HTML. Client-only widgets and offers that appear only in other places' database rows may not be in it.
- Database-driven offers for Jackery, Generali, BNESIM and Outdooractive were not seen in any sample. Whether DB rows exist for them was not checked: no database access was used.
