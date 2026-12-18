## December 18 selected security fixes
- [x] Restrict plan-saving database function to published destinations without changing existing records or access grants.
- [x] Add published-only checks to both public form handlers; eight rejection/success tests pass via `bunx vitest run --config src/test/security.vitest.config.ts`, build OK, live function and execution grants verified.
- [x] Mark only the two selected findings as fixed; no other finding changed.

## December 17 Gmail outreach infrastructure
- [x] New mailbox profile/sendAs and compose permissions verified: info@wildparkroutes.com; old mailbox read-only for exclusions.
- [x] 30-per-requested-day offline preparation, live URL/evidence checks, deduplication, Gmail readback recorder and manual-send workflow; Outreach label created.
- [x] Read 77 previous sent-message recipients, protect 59 unique previous addresses, initialize private tracking; 14 tests and three live URLs pass; Turkish usage note delivered. No prospect drafts created or sent during infrastructure setup.

## December 8 official-data follow-up
- [x] Allow anonymous and signed-in reads of reviewed place mappings and facts only; correct DOC and Natural England source terms.
- [x] Point the root project rules to the official-data rules and pass the focused access tests.
- [x] Request publication of the saved changes; both NPS schedules remain active.
- [ ] Report the latest three ingest-nps scheduler runs: run history is not exposed by the available tools, no published runs appear in the available logs, and the only stored batch is 179 alerts from the manual 15:28 UTC run.

## December 4 about, contact and legal corrections
- [x] Align privacy and contact wording with stored contact submissions, document actual sources and editorial limits, translate the German About additions, and date the revised pages December 4, 2026.
- [x] All 19 relevant tests pass; six desktop pages and three phone pages return 200, correct dates and wording, no overflow or page errors. Preview build OK; publication remains owner-controlled.

## December 3 guide search snippets and photo check
- [x] Check all 8,088 hero, gallery and guide-cover photo addresses: one broken gallery photo (Jacques-Cartier) removed with its credit; all others load.
- [x] Complete 88 truncated guide descriptions, replace the retired brand in 46 guide titles, rebuild RV/no-reservation/fly-and-drive snippets around the searched phrase, and make each guide's share image the photo its hero shows. SEO invariants and guide tests pass; code changes need publication.

## December 2 campaign removal
- [x] Remove Black Friday promotions and top advertising strips; restore regular homepage and destination rental cards with tracked partner links.
- [x] Verify rental links, desktop/phone presentation and relevant tests: 94 tests pass; home/Yosemite 200, regular tracked RV/car targets present, no campaign links, desktop/390px screenshots and no page errors/overflow. Live rollout requires publication.

## November 27 stop page-load AI spending
- [x] Remove live destination enrichment from all shared destination pages and disable its endpoint; 11 tests pass, EN Yosemite/DE Missoula preview pages return 200 without enrichment queries or page errors. Stored content preserved; live rollout requires publication.

## November 23 sitemap publication and IndexNow
- [x] Audit sitemap lastmod sources; preserve stored page-row dates, remove inherited destination dates from derived guides, repair no-reservation/Norway name collision, and prepare public change-log.xml RSS. Preview RSS 200 with 1,000 items; 23 JS and 13 Python tests pass; publication requested for saved code.
- [x] Submit 16,925 unique live-sitemap URLs to IndexNow: initial 403s, public key/homepage recheck 200, full retry accepted in 10,000 + 6,925 URL batches (HTTP 200). No submit-token secret created.
- [x] Submit sitemap.xml to verified Google Search Console property: HTTP 204; readback confirms November 23 submission/download, zero errors and warnings. This is not proof of whole-site indexing.
- [ ] Confirm new code propagation and change-log.xml live 200, then submit the RSS to Google: blocked by pending deployment; final live check still returned 404 and served the old derived-guide sitemap dates. Existing sitemap.xml remains live 200.

## November 21 international Viator repair
- [x] Reverify published Alto Garda cards and 16 EN/DE preview pages across eight countries; restore country-aware tracked searches in empty/provider-unavailable guide frames, repair blank-height/state handshake, verify three guides and a real approved Viator click. Commission credit remains unverified; follow-up code awaits owner publication.
- [x] Repair shared international place identity, country queries and tracked search links; invalidate pre-fix caches without deleting unrelated data.
- [x] Test production-backed listings on 40 country samples, EN/DE destination pages and mobile; trace shared guide consumers and record incomplete guide/external booking verification in scripts/audits/viator-international-2026-11-21.md. Owner publication required.

## November 20 French completion
- [x] Complete all 3,231 published French destination translations; 2,596 missing rows filled, six final exceptions reviewed without new calls; database readback confirms 3,231/3,231.
- [x] Add 45 French country-split sitemaps with 3,231 canonical park URLs and reciprocal published-only alternates; French country, region, park and map-to-park browser checks pass; phone header spacing corrected.
- [x] French homepage/destination interface complete, public translation pagination fixed and French directory has country filters/search/24-item pages. Road trips, search guides and other page families remain English; publication remains owner-controlled.

## November 20 WildParkRoutes search appearance and authority
- [x] Optimize EN/DE homepage and destination-directory metadata and verify four rendered heads and a credited 1200×630 matching share photo; 53 tests and preview build pass. New tags await next publication.
- [x] Validate all 245 live sitemap children (16,584 entries, 12,907 unique URLs; correct origin) and submit sitemap.xml to the verified WildParkRoutes property; accepted, zero errors/warnings; homepage indexed.
- [x] Verify 52 authority-domain redirects and audit both backlink profiles; retain report and link-update template in scripts/audits/wildparkroutes-seo-2026-11-20.md. External source-link updates/Change of Address completion need site-owner action; no disavow or ranking guarantee.

## November 20 affiliate attribution audit
- [ ] Verify Viator's reported two referrals and WildParkRoutes domain registration inside the partner account; blocked by unavailable account-report access.
- [x] Inventory 35,529 offers, every cached Viator product URL and 7,521 ROCKBROS feed links; confirmed identifiers retained.
- [x] Verify eight live pages, 100 representative outbound URLs and real EN/DE Viator/RV clicks; fix legacy Viator Awin/adaptor, parent-frame analytics, category/park context, US code loss, Netherlands and Canada-fallback errors; 111 tests pass.
- [x] Deliver Turkish report with exact code changes and preserved partner codes; no purchases, database edits or app publication.
- [ ] Restore EKTA booking link after Travelpayouts campaign subscription/approval; provider returns 400 "marker is not subscribed to campaign".
- [ ] Verify provider-blocked final pages and commission recording; Viator/Klook/Go City block automated access, Expedia/Vrbo require human verification, and no purchase was requested. Publish corrected site before live rollout confirmation.

## November 20 address-change correction
- [x] Redirect authority-domain root directly to the primary homepage; HTTP/HTTPS and www variants covered by regression tests.
- [x] Preserve established country mappings and return 410 for unmatched removed parks rather than redirecting to missing or unrelated pages; reported Diawling address covered by response-flow tests. Live rollout awaits publication; preview rejects custom Host headers.

## November 20 New Zealand production
- [x] Recovered four licensed photos using Wikimedia's required User-Agent; published four EN/DE destinations (47 total), retained exact publication readback, verified eight new pages, both map-pin flows and 360px phone layout.
- [x] Reconciled all 129 candidates against 43 existing EN/DE publications; four additional EN/DE bundles prepared; unsupported arrival claims withheld.
- [x] Restored 43 existing geography mappings; EN/DE map-marker navigation, 86 park URLs, German phone map and both sitemaps verified.
- [x] Published Aoraki / Mount Cook, Huka Falls, Wharariki Beach and Whirinaki with licensed photos, stored routes, ten approved offer rows each and German versions.
- [ ] Complete 82 remaining candidates: 25 exact official source matches retained; three additional fact bundles require editorial access/identity review and offline German translation installation; other factual/photo/access holds remain named in the production report.
- [x] Retained all 129 results in oceania/REPORT-2026-11-20.md; 82 additional candidates remain blocked by source/access/identity/routing evidence.

## November 19 Australia and New Zealand validation
- [x] Audit all 1,016 original candidates, merge 10 same-identity duplicates (AU 877/NZ 129), complete 22 sourced general coordinates and 40 NZ regions; retain 8 coordinate and 3 region gaps and scientific/access holds.
- [ ] EN/DE country map-to-park flow: blocked by zero AU/NZ database records, absent licensed covers, visitor-access evidence and EN/DE page content. Final sixteen browser checks cover both languages, desktop/phone and light/dark: all country pages 404, zero maps or park links; no fake empty maps or publications.
- [x] Retain per-place findings and 83 source-link checks (73 HTTP 200, 10 timeouts); repair slash-title parsing/list redirects, add country/Oceania metadata, pass six Python and eleven JS tests; report remaining blockers in oceania/REPORT.md.

## November 19 Australia and New Zealand catalogs
- [x] Assemble Nordic-format AU 887 / NZ 129 candidate arrays, separate external territories, retain 30 unknown coordinates and 43 unknown NZ regions; no publications or database writes.
- [x] Reconcile CAPAD 2024 name groups, 13 NZ current parks, 11 Great Walks, natural discoveries and recovered AU authority names (261 mapped, 33 unresolved/ambiguous); NZ archived country page is File Not Found.
- [x] Prepare 42 lossless batches, source-bound instructions/schema and retained evidence; five tests pass, build OK. Production-stage photo/access/partner/identity review remains explicit in oceania/REPORT.md.

## November 19 Czechia production
- [ ] Collect retained exact-place sources and licensed covers for all 45 catalog candidates, translate passing places into German and publish through existing checks.
- [ ] Verify actual EN/DE counts, country maps, park navigation and sitemaps; record named holds without fabricated facts.

## November 19 remaining Europe production
- [x] Completed Slovakia missing-place reconciliation: ten additional EN/DE publications, 53 total, all nine existing national parks; six invalid/out-of-scope candidates excluded. All 106 live pages and EN/DE map-to-park flows checked; dated report retained. Live sitemap freshness not verified.
- [ ] Produce Poland, Romania and Slovakia first, then the other 16 catalog countries (19 total, 819 candidates); do not invent two extra countries to match the requested count.
- [ ] Reuse cached source-first Nordic stages; publish passing EN/DE places and retain named factual/photo/access holds.
- [ ] Verify each produced country page, interactive map, park links and sitemap; report actual counts and blockers.

## November 19 live country and Norway verification
- [x] Live rollout reached Norway: country page 200 with 140 destinations and authority link 301 to Norway.
- [x] Audited 4,990 EN/DE destination targets: all 2,495 English and 2,207 published German pages return 200; 288 unavailable German CA/GB pages exposed by country maps.
- [x] Fixed German country-map translation filtering; CA/GB without published German destinations redirect to English in preview; 26 tests pass and publication requested.
- [ ] Confirm navigation fix in production: first live check still served old CA/GB German directories; awaiting deployment propagation.
- [x] Swept shared card links, language switchers, country/region/destination loaders, translation readers, sitemap and production scripts; corrected unsupported EN hreflang, German region/place fallback and German sitemap geography. Eleven tests and preview endpoint checks pass; published rollout requested.

## November 19 authority-country and park recovery
- [x] Recovered Europe menu and linked all eight remaining-country catalogs to their historical country identity; fixed Montenegro's list-page record and mapped Skadar to its existing real destination (819 candidates, no publications).
- [x] Added six missing live-country redirects (NO/SE/FI/IS/IE/NL), retained eight future mappings with publication guards; 32 JS and three Python tests plus six preview redirect/target checks pass.
- [x] Rechecked all 24 country mappings, then all 16 live country targets and one subsequent destination each across desktop/phone and light/dark (64 flows); all preview pages return 200 with no horizontal overflow. Authority domain DNS verified.
- [ ] Recover exact historical park URLs: November 19 retry still returned archived country 404s and CDX 503; no guessed park links. Switzerland's old menu reused Slovenia's path, so no Swiss mapping was invented.
- [x] Confirmed live rollout November 19 after propagation: Norway country target 200 and old Norway address 301 to its country directory.

## November 18 remaining Ireland then Italy
- [x] Reviewed all 35 holds; published 9 further sourced/credited EN/DE destinations, Ireland 133/159.
- [ ] Complete the remaining 26: exact-place licensed cover/source/location/access blockers recorded in west-europe/ireland-followup-2026-11-18.md.
- [x] Verified 18 new EN/DE pages, Google Maps link presence and German phone map 133/133; all 396 Italian EN/DE destination pages return 200 and 198/198 catalog places are already published.
- [ ] Resume Italy production only after Ireland completion, as requested; no duplicate Italian pages created.

## November 18 Ireland remaining destinations and audit
- [x] Published 19 former Irish holds with retained exact-place assignments and offline German translation; 124 destinations now published.
- [ ] Complete the remaining 35 Irish places; blocked by exact-place licensed covers, reviewed location or visitor-access evidence; named list in west-europe/ireland-audit-2026-11-18.md.
- [x] Audited all 124 publications for required fields and EN/DE plan structure; refreshed 27 stale German plans, corrected nine covers and targeted wrong-place prose/coordinates, removed mainland driving assumptions from five existing island pages. Full independent factual/language certification remains unavailable.
- [x] Verified all 248 EN/DE destination pages, both Irish sitemaps, four desktop cover views and German phone country map (124/124, no overflow); five tests pass and build OK.

## November 18 Belgium and Denmark production
- [x] Finish all 38 prepared Belgium publications with credited exact-place activity photographs; check all 38 EN/DE pages and refresh German texts for source-supported multi-day plans.
- [x] Collect cached source-bound facts for Belgium's 60 and Denmark's 64 catalog candidates using the existing Nordic stages; 38 Belgium and 48 Denmark bundles ready for translation, 22 Belgium and 16 Denmark factual holds recorded.
- [ ] Translate ready places offline into English/German and publish through existing completeness checks.
- [ ] Generate cached source-supported multi-day plans, refresh German plans and verify counts, country maps, pages and sitemaps.

## November 18 Netherlands production
- [ ] Enable NL country publication and resumable model-free facts from the retained catalog; preserve unknown access and reject wrong-place identities.
- [ ] Collect facts, translate EN/DE offline and publish passing places; record all holds without repeatedly spending credits.
- [ ] Verify published counts, country/destination pages and sitemaps; report remaining candidates.

## November 18 Netherlands, Belgium, Denmark and Ireland catalogs
- [x] Assemble source-linked NL 305 / BE 60 / IE 159 candidate catalogs and preserve/recheck all 64 Denmark records; 588 total research candidates, not publication-ready pages.
- [x] Reconcile nine inventory ledgers and retained authority navigation; NL/IE archived country captures return 404, historic park-name completeness remains unknown; note coordinates/regions and scope-review gaps.
- [x] Validate all country files and 26 lossless batches with five tests; package catalog sources and instructions without publishing.

## November 18 country exploration maps
- [x] Add shared English/German country maps using published destination coordinates, with region/search filters and destination links; countries without publications retain 404.
- [x] Audit 2,108 published coordinates and 3,954 daily map URL targets across 3,953 days; no invalid targets or waypoint-limit failures. Google Maps resolution remains unverified without live provider checks.
- [x] Verify all 15 country pages, desktop destination search/click and German mobile layout; 13 link tests pass and preview build OK.

## November 18 Iceland publication and multi-day plans
- [ ] Resume the 40 cached facts, translate offline and publish complete places through existing checks.
- [ ] Run cached source-bound AI day planning for published Iceland places and refresh German plans.
- [ ] Verify counts, English/German pages and sitemaps; report unsupported multi-day plans and separate 61 discovery holds.

## November 17 complete Finland holds
- [ ] Recover exact-place sources, verified coordinates and licensed unique covers for the 30 unpublished Finland catalog places.
- [ ] Prepare cached English/German content and publish through the existing completeness checks.
- [ ] Verify published records, both-language pages, photos and Finnish sitemaps; record any actual blockers.

## November 17 resume Sweden
- [ ] Resume cached facts and offline English/German translations for all 82 catalog places.
- [ ] Publish complete places with retained photo credits, routes and partner cards; resolve remaining factual holds where evidence permits.
- [ ] Generate source-bound day plans, refresh German plans and verify database, country pages and sitemaps.

## November 17 publish all FR/PT/GR places
- [x] Published all 199 catalog places (FR 123, PT 38, GR 38) with German versions; 41 former holds completed with AI-chosen articles/covers/locations; sitemaps and country pages live. Seasonal notes remain explicit "not verified" where no source exists.

## November 17 FR/PT/GR complete catalog and launch
- [x] Consolidate 42 original holds and 32 French inventory identities in one retained assignment runner; 7 regressions pass. 17/42 originals and 16/32 additions staged (13 newly staged this turn), only 2 official seasonal excerpts retained. DB remains 145 drafts; no publication or new database writes this turn.
- [x] Complete the 25 original and 16 inventory holds: exact-place licensed covers/article evidence, boat access and separate overseas geometry remain missing; 72 seasonal reviews incomplete. Apply newly staged content through guarded draft writes after review.
- [x] Recover all 42 catalog holds with exact identity, licensed covers and sourced access; keep overseas geography separate.
- [x] Reconcile and expand France against official park/site inventories without arbitrary count targets.
- [x] Prepare English plans, sourced seasonal notes and German versions for existing and added places; retain caches.
- [x] Validate, publish only complete destinations, refresh geography and verify country pages, itineraries and sitemaps.

## November 17 complete the 125 FR/PT/GR drafts
- [x] Recover and retain exact-place licensed covers, coordinates and airport facts from existing caches.
- [x] Correct English display text and replace seasonal placeholders with sourced information or explicit named unknowns.
- [x] Save all English content and German translations with draft-only guards; do not publish destinations or regions.
- [x] Verify all 125 records, image availability, translation structure, country 404s and sitemap exclusions.

## November 17 FR/PT/GR draft-only import and read-only audit
- [x] Apply exact existing 0015 SQL through the normal migration tool; tool recorded 0016 as well, conflict-safe. Readback: 18/7/13 regions, all draft.
- [x] Execute France, Portugal, then Greece SQL separately in order; readback: 78/25/22 destinations, all draft.
- [x] Verify zero duplicate slugs globally and zero new publications; all 125 lack cover/credit/tagline/plan because supplied SQL inserts identities only. Preview and live country URLs 404; both sitemap indexes exclude these countries.
- [x] Deliver read-only report and full 185-row findings table: database text absent; local bundles have 30 non-English places (25 FR/5 GR) and 125 seasonal placeholders. No application code/content fixes; only tool-owned migration metadata and this task record changed.

## November 16 Nordic Claude handoff
- [x] Prepare 658 source-linked NO/IS/SE/FI/DK candidate records (224/188/82/100/64) in the Claude format; all 128 current national parks and 18 Norwegian scenic routes reconciled, plus Finnish hiking and Danish nature/pilot inventories. Unknown coordinates/regions and candidate references remain explicit; 10 realm-territory candidates are a separate supplement.
- [x] Inspect recovered authority Europe navigation and Nordic country captures; country paths confirmed, but File Not Found/missing captures prevent historical park-name recovery. Archive evidence retained; no claim of complete historical park coverage.
- [x] Validate all catalog structures and nine enumerated inventory mappings, eight tests and 28 lossless handoff batches; deliver inspected ZIP with reports/instructions. No destination publication requested.

## November 16 complete DACH audit
- [x] Audit all 316 catalog destinations: 168 DE / 81 AT / 67 CH published; final park completed with licensed Purbach cover and sourced nature-park-office map anchor; 316 cached German versions saved, routing identities retained.
- [x] Verify all 632 English/German pages (200, heading and metadata), all 316 displayed covers in Chromium, unique covers and published regions; six desktop/phone visits per language and German itinerary navigation checked, 296 JS / 78 Python tests pass. Source gaps remain explicit; offline German language quality and claim-by-claim factual accuracy are not certified. No app publication performed.

## November 16 flexible DACH completion
- [x] Process all previous 63 holds without model calls: 62 published with Wikipedia overviews, coordinates and licensed covers; operational gaps remain unknown.
- [x] Read back all 62 published records and check all 62 pages (HTTP 200); three browser checks, 75 policy tests and preview build OK.
- [x] Publish Neusiedler See–Leithagebirge Nature Park using the officially named Haus am Kellerplatz visitor-office anchor and matching independently mapped point; no park-centroid claim.

## November 16 Gemini completion for the remaining 79 DACH places
- [x] Process all 79 in one bounded sequential Gemini batch after cached evidence/photo/location preparation; 16 calls, no replays or research subagents.
- [x] Publish 16 eligible pages; all return HTTP 200, operational fields read back, 70 Python tests pass. List: dach/gemini-completion-2026-11-16.md.
- [x] Process the remaining 63 under the owner-approved Wikipedia overview policy; 62 published, one coordinate hold tracked above.

## November 16 remaining 100 DACH places
- [x] Collect tourism search candidates and Wikipedia page responses for 100 places without research subagents; missing Wikipedia articles excluded, remaining background requires identity review.
- [x] Review exact-place excerpts and publish 21 eligible pages without content-model calls; three new pages return HTTP 200 with correct titles.
- [x] Process 79 places through the requested Gemini batch; 16 published and 63 explicit holds recorded in the completion task above.

## November 15 remaining DACH production
- [x] Process all 300 unpublished DACH destinations in one no-model batch: Berchtesgaden published, 299 held; previously published rows skipped.
- [x] Complete the earlier 299 destination holds through subsequent cached batches and the approved DACH Wikipedia-overview policy; final 316-place readback is recorded above.
- [x] Record baseline 173.67 credits separately from zero content-model calls; verify new published record and run regression checks.

## November 15 flexible UK production
- [x] Complete the four actual UK holds from the earlier 19-place list without model calls: three parks published with licensed stored photos; North Coast 500 added as a sourced road-trip overview. Desktop/phone checks and all tests pass; app publication remains required.
- [x] Restore global Vrbo/Expedia cards independently of catalog stays; verified loaded photos, Seven Sisters real Viator listing and empty-result tracked search card on desktop/phone. 290 JS / 53 Python tests pass.
- [x] Free completion published 15 additional UK places without model calls, using official excerpts and scope-matched photos; existing published places are skipped on reruns.
- [x] Categorize the previous 56 UK holds, approve 39 additional source packets, repair exact-place photo filtering, and process the cached publication batch: 37 published, 19 held. 52 Python / 288 application tests pass; three desktop pages and one phone page checked.
- [x] Finish four UK holds: Roe Valley, Gortin Glen and Oxford Island have licensed covers/supporting photos; North Coast 500 uses official route sources. Full-page factual/photo audit remains a separate unfinished task.
- [x] Accept one-day and multi-day destination plans throughout generation, publication and browser parsing without weakening exact-source checks; 44 Python and 288 application tests pass.
- [x] Run remaining UK catalog through the publication batch; 16 new pages published (30 UK total), including four compact visits, with five public page checks and desktop/mobile verification. Thirteen retained outputs reused; only three new paid calls, no replays.
- [x] Process the previous 115-place batch: 59 published, 56 held for explicit evidence/photo/coordinate/output reasons; UK total 89 published. Final all-page factual/photo audit remains pending production completion.

## November 14 map resilience
- [x] Add shared OSM raster recovery, loading/error states, retry and Maps handoff; preserve stored route geometry and markers.
- [x] Verify normal, primary-provider-blocked and all-providers-blocked maps on desktop and phone, including German errors; 12 tests pass and preview build OK. Not published.

## November 12 domain & international URL plan (Bölüm 2)
- [x] Step 1: central site config; all hard-coded origins in app code use it.
- [x] Step 2: country_code/region_slug/currency on destinations + regions table (51 US regions).
- [x] Step 3: shared address builder with tests.
- [x] Steps 4+5: country/state pages (EN/DE), nested destination & guide addresses, 301s from all old forms, sitemap/RSS/JSON-LD/breadcrumbs updated.
- [ ] Steps 6-9: country-aware partners, split sitemaps, migration day, final checks.

## November 11 daily Maps and travel metadata
- [x] Mobile-safe segmentation: three intermediate waypoints, overlapping parts, no silent truncation; Acadia day two preserves its independent endpoints in EN/DE.
- [x] Collect all 500 public destinations / 1512 days / 3039 stops once into a canonical query/source-coordinate cache, with a missing-coordinate report and no per-visit lookup.
- [ ] Independently verify the remaining 2364 stop coordinates; blocker: stored source markers do not establish these exact locations. Canonical place-qualified Maps queries remain available, but resolved destinations and road access are not verified.
- [x] Daily actions added to Fly & Drive, no-reservation and RV guides; existing loop/corridor controls share the mobile-safe splitter and corridor loads reject missing stops.
- [x] Stored-fact metadata updated across six travel families and DE versions; 12 browser pages checked, phone day-two button visible without overflow or page errors.
- [ ] Verify handoff and navigation in the real Google Maps phone app; blocker: native Maps cannot be launched in this sandbox. Site-generated URLs and day boundaries tested, not Maps results. Changes not published.

## October 25 affiliate copy cleanup
- [x] Remove repetitive partnership/commission and generic pricing notices across page families; retain footer Affiliate Disclosure link, legal page, tracking, photo credits and estimate qualifiers. Update the legal page's outdated description of labels.
- [x] Verify nine representative pages, footer disclosure navigation, retained estimate labels/sponsored links, no page errors and 33 existing tests; preview build OK. Not published.

## October 24 selected homepage collage correction
- [x] Replace the incorrectly applied cinematic opening with the selected left-copy / three-photo staggered collage and working search; retain all lower homepage sections.
- [x] Verified all three images at 1280/977/390px, no horizontal overflow or page errors; Yellowstone search opens its actual destination page. Preview build OK. Inspirational scenes are generated, clearly labelled, and not represented as verified destination photographs; nothing published.

## October 24 photo, contact and publishing request
- [x] Replace all eight city covers with exact-place licensed Flickr/Pexels scenery; verify loaded photos/credits on desktop and phone, no overflow/errors. Sources: scripts/audits/city-cover-sources-2026-10-24.json. Rejected Sacramento candidate with conflicting location metadata.
- [x] Replace incorrect public email with info@minialife.com and remove the owner's personal name from public content; repository and all application database text fields checked.
- [x] Validate and verify the current contact form's mail-app handoff at desktop/phone sizes; required fields, limits, safe encoding and explicit not-sent notice; four tests pass.
- [ ] Enable direct contact email delivery; blocker: no email sender domain configured. Owner must complete the email setup dialog; current validated mail-app handoff remains available.
- [x] Security check completed with no critical findings; 150 tests passed; request publication after final photo checks.

## October 24 full implementation audit
- [x] Audit shared templates and all 3,525 sitemap content URLs: all 200, required metadata present; corrected two duplicate-title pairs and read changes back. Fixed destination planning order/tours anchor, inactive save/view-all controls, shared image failure handling, Viator ratings/resize/error states, subject-mismatched Tiqets photo, estimate labels, related cards, mobile footer resize and About/static presentation.
- [x] Verify 15 representative pages at 1280/390px (30 views), destination search→Acadia, real Yellowstone Viator click, all travel-family four-product rows/swipe, successful-empty and simulated frame-error states, section order and 145 tests. No observed overflow/page errors; build OK. Report: scripts/audits/implementation-audit-2026-10-24.md.
- [x] Record remaining external limitations: all eight scenic-city replacement photos remain incomplete (Wikimedia downloads return 403; only five locations had verified candidates). Removed wrong-country/state Branson/Ely gallery photos; retained correct existing covers. Live rental forms and full independent factual/photo-location verification remain unverified; no publication.
- [x] Eight scenic-city replacements completed using verified alternative sources in the photo/contact request above.

## October 24 REI-style visual rebuild (step by step, owner approves each step)
- [x] 0. Shared design system: stone background, #1B4431 green, mustard/terracotta badges, serif headings, card kit, phone swipe rows with progress line, photo thumbnails instead of icons.
- [x] 1. Homepage: hero, What is MiniaLife + 3 steps, 5 photo start squares, 1+4 places, 4 loops, rentals, 3 stay types, 3 green guide cards, 4 trip essentials, Why MiniaLife, collapsible phone footer.
- [x] 2. Destination list, Road Trips, Gateway, Trip Guides and the 3 guide lists use the new photo cards; homepage car cards removed.
- [x] 3. Destination pages: repeated facts removed, large booking buttons, serif card titles, no repeated stay photos, scenic city covers.
- [x] Requested before step 4: merged ticket partners into The moments you came for, removed illustrative Viator activity offers; individually called all 500 place functions. 339 retain provider-text-matched results, 161 have no matching results, zero request errors. Reject unrelated destination results; report in scripts/audits/viator-destinations-2026-10-24.json. This is automated relevance screening, not manual location/meeting-point verification.
- [x] 4. Guide pages (Fly & Drive, RV, No Reservation, loops, gateways, search guides): shared photo snapshots/booking steps, serif heroes, square stop thumbnails, overseas-note photos, collapsed FAQs, mobile swipe/progress and auto-height provider frames. Eight representative pages checked at desktop/phone sizes, no page errors/overflow; actual Viator click and mobile swipe verified, 28 tests pass. Steps 5–6 remain for owner review; no publishing.
- [x] 5. About and static pages: shared unframed reading layout, serif scale, photo thumbnails/three steps; removed obsolete packing and unsupported full-verification claims; updated disclosure partnerships.
- [x] 6. Final desktop/phone checks, all sitemap URLs and 145 tests; limitations recorded in the implementation audit above.

## October 24 REI-inspired site-wide presentation (in order)
- [x] 1. Homepage: explain MiniaLife, add three-step How it works band and five clear discovery entries immediately after the cover.
- [x] 2. Card standards: 4:3 destination/route photos, square gear photos, data-backed facts, honest prices, consistent action hierarchy and compact credits; preserve Gear Shop design.
- [x] 3. Travel pages: shared Trip Snapshot/quick navigation across destination, Fly & Drive, RV, no-reservation, loops, gateways and search guides; flight → vehicle → stay → tours → gear booking sequence, without invented vehicle/permit claims.
- [x] 4. Phone experience: 85%-width swipe rows, 48px touch controls and compact destination/hub filter dialogs.
- [x] 5. Verified seven representative travel families on desktop/phone, all four quick-nav anchors, four loaded gear images and swipe movement, homepage → airport routes navigation and destination search filter; 44 tests passed. Head metadata audited; provider quote forms remain externally blocked as recorded below. No publishing performed.

## October 24 contextual trip essentials
- [x] Select real approved-partner ROCKBROS products and match exactly four distinct items to destination/route context; bike-only repair/mounting equipment is restricted to cycling trips. Prices and stock are recorded feed values, not live guarantees.
- [x] Add page-matched horizontal product cards after planning content on destination, Fly & Drive, RV/camping, no-reservation, loop, gateway and existing search-guide pages; preserve Gear Shop.
- [x] Verify 13 tests, all four photos on 11 representative travel pages, an actual tracked product-store click and phone next-card interaction with no page errors; build OK.

## October 23 positioning-led competitor analysis and SEO
- [x] Verify closest business substitutes and actual search competitors; save a sourced report and keyword-to-existing-page priorities (marketing/minialife-rakip-seo-2026-10-23_v2.md).
- [x] Improve existing homepage and gateway/hub metadata and navigation; add visible-order gateway structured data; no new satellite guides.
- [x] Verify 11 representative pages, 30 tests, homepage-to-SFO navigation and phone search; read GSC through the selected https://minialife.com/ property (6 clicks/29 impressions; four priority routes not indexed). Preview build OK; publishing requires the owner's request.

## October 23 rental partner cleanup
- [x] Isolate conflicting rental widget scripts, strip malformed heading fragments, and show a tracked search button instead of empty fields.
- [ ] Verify provider-hosted live forms with real location/date input: external widget fields do not load in the preview; provider script delivery must be available before this can be verified.
- [x] Remove all homepage cards listed in the attachment.
- [x] Replace other rental providers in shared destination/guide paths with Motorhome Republic and two Airport Rentals car/SUV options; 504 stored car/service offers updated; seven representative page types return 200 with tracked links and loaded car/SUV photos; direct Airport Rentals click verified.

- [x] Provide covers on all 80 published search guides: retain 32 credited dedicated covers and reuse the matching destination's credited hero on the remaining 48.
- [x] Remove misleading duplicated destination-cover images from partner cards on guide and destination pages.
- [x] Verify all 80 guides' metadata, image fallback, and desktop/phone layout; published Lovable badge was confirmed hidden.
- [x] Restore distinct credited illustrative images to stay, rental, activity, gear and information cards on all 20 published destination pages; verify RVshare/REI labels and desktop/mobile rendering. Brand-specific listing photos are not available; these images are illustrative, not actual partner inventory.
## Awin attribution correction
- [x] Correct publisher identity and centralize Harvest Hosts links; 11 affiliate tests passed and the Yellowstone Harvest Hosts link uses the corrected publisher in preview.
## Service card photography
- [x] Consolidate preparation partners into Before you hit the road, replace offline maps with luggage storage and link Car Rental to EconomyBookings; verified all four partner links in the preview.
- [x] Add real credited photos to Travelpayouts cards and BikesBooking/EconomyBookings to homepage rentals.
- [x] Audit shared card photo matching, add 50 licensed Commons choices and reduce repeats across destination/guide/home cards; photos remain illustrative, not verified partner inventory.
- [x] Test image selection and verify desktop/mobile card images and partner links on homepage, Grand Teton, Yosemite, Moab and a search guide.
## Tier 1 rollout (187 places, waves)
- [x] Wave 1: 27 national parks published with 108 guides (sitemap 241)
- [ ] Trip budget panel shows "not available" on destination pages (pre-existing, also on the original 20)
- [x] Remove packing and extra-information panels from all destination plans; stop generating packing text and toolkit photos in future waves.
- [x] Wave 2: 21 places published with 84 guides (sitemap 346)
- [x] Wave 2 held places published via gateway-town anchors (Henderson LA, Red Lodge MT, Blowing Rock NC); sitemap 1026
- [x] Wave 3: collect and cache credited photos, coordinates, nearest-airport drives, and route lines for all 133 new Tier 1 places; verify unique cover photos.
- [x] Wave 3 first release: 5 complete places published (Bozeman, Breckenridge, Broken Bow Lake, Bryce Canyon Region, Buffalo National River), with 20 indexable guides; verify preview pages and sitemap.
- [x] Wave 3 batch 2: 25 places published (incl. Buena Vista), 100 guides, all 600+ words (avg 789), sitemap 496.
- [x] Wave 3 batch 3: 59 places published, 236 guides (min 732, avg 787 words), sitemap 791.
- [x] Wave 3 remaining: 44 places published with Gemini 3 Flash, 176 guides (min 786, avg 931 words), sitemap 1011.
## Tier 2 (200 places, Gemini)
- [x] Tier 2: 191 places published with 764 guides (min 773, avg 944 words)
- [x] 6 held Tier 2 places published with alternative Commons photos (Helen, Allagash, Natchez Trace, Maah Daah Hey, Chequamegon-Nicolet, Blue Ridge Foothills)
- [ ] Lost Maples held: no relevant licensed landscape photos on Commons
- [ ] Jean Lafitte, Tallgrass Prairie held: cover photo already used by another place (not requested)
- [x] Tier 2 SEO: guide titles ≤60 / descriptions ≤160 chars (auto-trimmed on insert); destination descriptions include season + guide topics; sitemap auto-lists published guides
- [x] Tier 3: 39 places + 156 guides published (min 774 words); sitemap 2206
## Approved Pinterest rollout
- [x] Verified official RSS allowance: up to 200/day; implemented account-wide UTC releases with tests and retry-safe scheduling.
- [x] Rendered/uploaded 2,139 branded 1000×1500 JPEG pins; tested 2,200 names, RSS/copy and UTC daily limits; three stored images open publicly. Five satellite-image cards excluded.
- [ ] Remaining 56 cards blocked by unavailable/insufficient-resolution source photographs; see scripts/content-pipeline/pin-photo-blockers.json. Do not publish blurry substitutes.
- [ ] Publish the approved RSS updates: current live feed still returns old items; preview honors releases from October 17 UTC. Publishing requires the owner's request.
## Destination-specific travel content
- [x] Prepare reservation notes and stored daily itineraries/local tips for all 446 destinations, with source links, database lease and credit/policy pause guard; 1,350 daily plans and 2,230 tips.
- [x] Replace generic day flow/field tips with stored local content; add 633 source-coordinate sightseeing markers across 324 destinations without changing airport-drive geometry. No guessed markers for unmatched places.
- [x] Validate all stored structures and sample Yellowstone, Acadia, Adirondacks, Zion and Florida Keys pages; phone layout, downloaded trip and marker popup verified. Future releases require local travel content. Full independent factual review of every generated sentence is not claimed.
## Independent destination content review
- [x] Visit all 440 published destinations: all render 3–4 day plans with no page errors; recheck every map using successful terrain-tile responses after fixing worker loading. Catalog-only pages cannot be visited publicly.
- [x] Read all 446 cached travel texts; apply 148 distinct field corrections across 96 destinations with a dated source ledger. Read back 146 public field changes successfully; two catalog-only Tallgrass Prairie fields checked through the database.
- [x] Screen all 631 public marker records; exclude 14 wrong-identity and 33 unverified-location candidates and correct two official coordinates. Remaining 586 stored markers are not all independently coordinate-verified.
- [ ] Complete claim-by-claim independent verification for every remaining sentence and every retained marker. Evidence gap: external source verification currently covers targeted findings, not every assertion; prose reading, page visits and working maps do not establish factual accuracy.
## AI search readiness
- [x] Add a curated public-only llms.txt and explicit OAI-SearchBot/PerplexityBot access while retaining affiliate-tracking exclusions; verify both files return 200. Existing training-bot policy unchanged; llms.txt is not a ranking guarantee.
- [x] Model visible daily plans as ordered TouristTrip structured data with BreadcrumbList; remove inferred inventory availability and emit real JSON-LD scripts. Seven related tests pass.
- [x] Add three sourced direct answers each for Yellowstone, Grand Canyon and Moab plus matching dated reservation overrides; verify all nine answers and trip stop order in SSR HTML, desktop and phone. Correct Arches' 2026 entry rule from NPS. No claim of external AI citations or full-site fact verification.

## Fly & Drive (pSEO)
- [x] Step 1: template + 3 noindex pilots (Yellowstone, Zion, Moab)
- [x] Step 2: open all 440 + sitemap; illustrated booking cards, first-night lodging limited to Expedia and Vrbo.
- [x] Step 3: verified all 440 preview pages' unique titles, metadata, canonical URLs, indexability, structured data and visible FAQs against the sitemap; added destination-guide links and shared reviewed reservation notes. Yellowstone navigation verified; 17 tests passed, build OK.
- [ ] Fly & Drive publish + GSC sitemap resubmit: deferred by owner; wait for explicit publishing request.

## Programmatic SEO Phase B (no-reservation, loops, RV/camping)
- [x] Step 1: noindex pilots (3 per family)
- [x] Step 2: open all eligible pages, internal links, child sitemaps
- [x] Step 3: SEO validation pass (584 pages OK)

## ROCKBROS sample gear guide and site palette
- [x] Build /gear/7-bikepacking-essentials with seven actual catalog products, mobile swipeable recommendations, comparison and FAQs.
- [x] Apply beige backgrounds, white cards and dark-green CTAs site-wide; add header/footer guide links.
- [x] Verify all seven product images, catalog prices, publisher/advertiser IDs, new-tab tracking, desktop/mobile layout, previous/next controls and FAQ interaction; five tests pass, build OK. Publishing remains deferred.

## Direct Viator activity integration
- [x] International parks: any-order name matching, spelling variants, UK city geography and nearest Viator city/town outdoor fallback (sample 7/26 → 18/26 pages with real listings).
- [x] Record confirmed direct affiliate parameters and review the supplied API licence conditions and sandbox/production status.
- [x] Verify securely saved VIATOR_API_KEY against production search: real products and account-attributed links return 200. Bulk product access returns 403; use the permitted search endpoint.
- [ ] Replace generic destination activity recommendations site-wide; outside the approved Grand Circle pilot scope, awaiting a separate rollout request.

## Grand Circle corridor partnerships
- [x] Add compact flight, Motorhome Republic, EconomyBookings and Airalo booking links below the map.
- [x] Add three production Viator products for Page, Zion and Las Vegas, with provider photos, current starting prices, ratings and API-issued direct tracking.
- [x] Verify three real listings, loaded images, direct booking click, noindex experience document and desktop/mobile layout; nine attribution tests pass, build OK. Pilot remains unpublished and noindex.
## New destinations (66 total, 6 waves) — plan 2026-10-22
- [x] Wave 1: 12 gateway cities published (San Francisco, Los Angeles, Miami, Orlando, Denver, Boston, Honolulu, Phoenix, Tucson, Salt Lake City, Portland, Williams) with 48 guides
- [x] Wave 2: 12 entry cities published (New York City, Philadelphia, Atlanta, Nashville, Houston, Dallas–Fort Worth, Sacramento, Charlotte, Minneapolis, Pittsburgh, San Antonio, St. Louis; Seward/Fairbanks already existed) with 48 guides
- [x] Waves 3–5: 36 places published in one run without search guides (20 planned names already existed and were replaced with new towns); all 36 pages verified
- [ ] Wave 6: finish 6 catalog places (Badlands, Beartooth, Blue Ridge, Jean Lafitte, Lost Maples, Tallgrass Prairie)

## Domain switch day (wildparkroutes.com)
- [ ] Connect wildparkroutes.com and make it primary (Project Settings → Domains)
- [ ] Set MIGRATED = true in src/config/site.ts (old domain then forwards only live pages, 410 for the rest)
- [ ] Replace minialife.com in public/robots.txt and public/llms.txt
- [ ] Connect world-national-parks.net to the project (non-primary)
- [ ] Publish; submit new sitemap and Change of Address in Search Console

## Canada launch (plan 2026-11-15)
- [x] Run all remaining 105 Canadian places through one cached bulk source audit; 37 evidence-matched textual corrections saved with guarded readback, evidence gaps recorded.
- [ ] Independently establish all remaining Canadian factual claims; blocker: retrieved sources/model audits did not establish 6,167 leaf fields. Bulk processing is complete, full factual verification is not.
- [x] Enforce approved cached source-first writing for future destination summaries, travel plans, reservation notes and search guides; 285 JS and 22 Python regression tests pass.
- [x] Finish Saskatchewan Landing and refresh canonical geography for wave 3; 144 Canadian places are published, four held for photos.
- [x] Screen all 148 Canadian records/photo assignments and apply targeted sourced corrections to 54 records; retain rejected-photo decisions and report unresolved photos.
- [ ] Complete independent claim-by-claim and visual verification of every Canadian sentence/photo; external source access and licensed missing photos remain blockers. Metadata screening is not full verification.
- [x] Use Canada-specific USD market estimates; 285 JS and 13 Python tests pass; desktop/mobile travel and daily Maps controls checked.
- [x] Cleaned catalog: scripts/content-pipeline/canada/catalog.json (148 places, 20/84/44 by wave, 18 fly-in)
- [x] Database: 13 CA regions (draft), destinations.park_authority + access_type
- [x] Canadian airport search + anchors in prepare-wave.py
- [x] Wave 1: 20 places published (photos reviewed, main-airport overrides, official reservation sources)
- [x] Hide US-only partners + Black Friday on CA pages; test
- [x] Canadian rental/stay benchmarks remain in USD, based on Canadian market data with dated exchange conversion and source links.
- [x] Fly-in page variant: no road rental/daily driving controls; expedition stages instead of a three-day circuit, matching structured data.
- [x] Wave 2: 81 places published
- [ ] Held for licensed exact-place photos: Alice Lake, Dollar Lake, Murray Beach provincial parks and Tuktut Nogait National Park.
- [x] Wave 3: Saskatchewan Landing completed; wrong Texas Tuktut Nogait imagery withheld; geography refreshed.
- [ ] Full factual certification: earlier 39 places reviewed; all remaining 105 bulk source-audited with evidence gaps, not certified. See scripts/audits/canada-bulk-2026-11-15/README.md.
- [ ] German Canada versions and world-national-parks.net Canada 301s: not part of this audit; require translation and verified old URL mapping.

## UK (source-first)
- [ ] Collect and review official England wave-2 evidence for all 45 places, then run the optimized combined writer only for evidence-ready places; retain held reasons and defer the final full-site audit until production ends.
- [x] England wave 2 started: 45 draft identities and cached source packets saved; Richmond Park and Rutland Water have reviewed six-stop packets, photos/routes and saved plans from two paid calls. No new places published; 34 Python tests pass.
- [ ] Complete remaining 43 England source reviews and production; blockers: visitor/access evidence and six reviewed stop identities still incomplete. Island records use the existing non-road template pending ferry-specific evidence, not invented mainland drives.
- [x] Optimize combined generation, compact evidence, source-bound stop IDs and resumable single-command batches; 288 JS + 33 Python tests pass. Live New Forest output retained, not published because operational claims lack evidence.
- [ ] Continue England wave 2: two reviewed destination drafts prepared; 43 still need approved visitor evidence and stop identities; no new pages published.
- [x] Pilot wave: 14 of 15 national parks published
- [x] New Forest: individual official walk pages now establish six stops; corrected retained output saved as draft, awaiting final audit.
- [ ] UK price benchmarks (currently "Check live price")
- [x] Ireland: 105 published

## November 15 England reviewed batch
- [x] Screen all 45 England source packets and New Forest; retain actual per-place evidence decisions, never auto-approve source fetch success.
- [ ] Complete 34 England holds: individual official visitor/access evidence, tidal/island arrival checks and compact single-day presentation are missing; see dated review report.
- [x] Repair apply/runner outcome checks and guarded draft readback; single cached batch saved 12 reviewed drafts including New Forest. New pages remain drafts pending final audit.
- [x] Run regressions and guarded readback: 288 application / 37 Python tests; 11 England + New Forest saved, 34 England held with per-place reasons.

## November 16 DACH chunks
- [x] Process Germany exact-place media anchors and offline German translations: 20 translated packets, 14 more published, including Berchtesgadener Land photo and five original coordinate holds; Ammergau remains photo-blocked. Jasmund HTTP 200/Expedia/Vrbo and 14 tests/build pass. Snapshot balance 160.32→158.42; no Gateway model calls. Machine translation needs language-quality review (Jasmund wording is awkward).
- [x] Germany English discovery and publication batch: 157 checked, 24 new English packets, 18 new places published; 133 discovery holds, six coordinate holds and one photo hold remain. Country-matched Wikipedia is background only. Lake Chiemsee HTTP 200/heading/Expedia/Vrbo verified; 13 Python tests and build pass. Balance snapshots 162.72→161.62, not final task attribution.
- [x] Expand Austria English discovery through cached national/regional sitemaps: 27 approved packets, 15 new destinations published, 12 held for coordinates; 50 source-discovery holds retained. No model calls, translation service or subagents. Lake Attersee HTTP 200, heading and Expedia/Vrbo checked; 10 Python tests and preview build pass. Workspace balance snapshots 165.82→164.22, not final task attribution.
- [x] Chunk 1 Switzerland: 25 more published; held for coordinates (8), photos (5), quote check (1), no official page found (~25).
- [x] Finish Austria publication: 81/81 published in the final catalog audit under the approved flexible source policy; unknown current rules remain unknown.
- [x] Finish Germany publication: 168/168 published with stored German versions; machine translation is not independently language-certified.

## Italy (Southern Europe wave)
- [x] 190 of 198 Italian places published (English).
- [ ] 8 held: Capri and Aeolian Islands (ferry evidence), 3 source text never names the place, Great Dolomite Road article, Chianti coordinates, Monti Lattari cover.
- [x] Multi-day plans: 239 of 506 Europe places now 2-3 days (IT 88, DE 69, AT 49, CH 33); German day texts refreshed for 151 DACH pages.
- [ ] 267 places stay 1-day: their sources name too few separate sights.
- [ ] German versions of Italian pages (translation run) not done yet.

## Rest-Europe üretimi (devam)
- [x] PL facts: 47 yeni kaynak paketi, 11 held (kapak/makale eksik)
- [ ] PL translate: çalışıyor (/tmp/pl-translate.log) → ardından `publish --country pl --apply`
- [x] RO 33, SK 53 yayında (Romanya adres hatası düzeltildi; Slovakya dokuz mevcut millî parkı kapsıyor).
- [ ] Sıradaki ülkeler: cz, hu, si, hr, me, ba, rs, bg, al, mk, ee, lv, lt, lu, mt, cy (her biri: facts → translate → publish --apply)
- [ ] Her ülke sonrası ülke sayfası + harita doğrulaması

- [x] Produce MK → BG → BA → LT → ME → LU (EN/DE), verify country pages and maps (135 published; 18 named holds in production-report.json)

## November 19 Europe-wide audit
- [ ] Publish the corrected authority redirects after owner approval and verify the live destinations.
- [ ] Audit all published European destination data, translations, regions, routes and retained catalog holds.
- [ ] Check English/German country, region and park links plus authority-domain redirects; repair verified failures.
- [ ] Exercise country maps and park navigation; record evidence and external blockers in a dated report.

- [ ] French (fr): /fr home, destinations, country/region/place pages + FR labels live; bulk place translation running (resumable: translate-content.py --locale fr --all). Next: French sitemap children, then road trips/guides in French.

## November 22 approved Rule A cleanup
- [x] Add the nine exclusions through a function-only migration; verify original backup counts.
- [x] Apply 03b in one transaction with original safety checks; first successful run completed.
- [x] Run 03b a second time: en/de/fr each changed zero rows; all original safety checks passed.
- [x] Revoke direct private-schema grants; verify public-role denial, unchanged outside-table/status hashes, and save exact counts plus fifteen before/after examples.
- [ ] Prove zero effective reader access: blocked by managed supabase_read_only_user membership in pg_read_all_data, which grants schema USAGE and backup reads independently of ACLs; no project-wide role change authorized.

## November 22 approved reviewed rewrites
- [x] Verify original backups and public-role denial; commit preflight report and current token baseline.
- [ ] Execute only 06 twice and verify new backups, applied/skipped fields, examples, timestamps and unchanged outside tables/statuses; blocked by inability to submit the complete 225,519-byte script intact through this session's available execution path. No database write attempted.

## December 2 photo variety
- [x] Remove old campaign link from test records (Acadia tests green).
- [x] Guide covers rotate through the place's own activity photos when no gallery exists (helps 223 places; 889 more get extra variety).
- [ ] Gallery top-up for the ~2,000 places with a single photo: candidates collected by collect-gallery-photos.py into gallery-topup/candidates.json; review a sample, then write gallery + credits to the database.
- [x] Wikimedia gallery top-up: 1,321 places received 1–3 reviewed photos of their own (901 published places still have no gallery; no matching Commons category or no photo passed review).
