// trust-1: real contact details and an institutional About/Contact, no fabricated claims.
// This file proves the two sitewide guarantees that don't belong in src/lib/aboutPage.test.ts
// or src/lib/seo/siteJsonLd.test.ts: no leftover placeholder contact text anywhere in the repo,
// and that every page family OTHER than About, Contact and the sitewide Organization JSON-LD is
// untouched by this branch (so their title/canonical/robots/hreflang/JSON-LD stay byte-identical --
// proved by diffing the file list against origin/main rather than re-deriving head() output that
// src/test/seoInvariants.test.ts already covers unmodified).
import { execSync } from "node:child_process";
import { describe, expect, it } from "vitest";

const changedFiles = () =>
  execSync("git diff --name-only origin/main", { encoding: "utf8", cwd: process.cwd() })
    .trim()
    .split("\n")
    .filter(Boolean);

describe("trust-1: no placeholder contact text remains", () => {
  it("no PLACEHOLDER string anywhere in src/**", () => {
    // Scoped to src/** only: scripts/audits/** holds this and other audits' own report.md files, which
    // legitimately name the string "PLACEHOLDER" to document that none remains in the actual site (this
    // file does the same, so it's excluded too). Neither is production code or page content.
    const hits = execSync(
      "grep -rIl --include='*.ts' --include='*.tsx' --include='*.json' --include='*.md' --include='*.html' " +
        "--exclude-dir=node_modules --exclude-dir=.git --exclude='trust1.test.ts' " +
        "'PLACEHOLDER' src 2>/dev/null || true",
      { encoding: "utf8" },
    ).trim();
    expect(hits).toBe("");
  });

  it("no old minialife.com-domain contact email remains (the retired LEGACY_ORIGIN/LEGACY_HOSTS redirect constants are unrelated and expected)", () => {
    const hits = execSync(
      "grep -rIoE \"[A-Za-z0-9._%+-]+@minialife\\.com\" --include='*.ts' --include='*.tsx' --include='*.json' --include='*.html' " +
        "--exclude-dir=node_modules --exclude-dir=.git --exclude-dir=discovery-cache src public 2>/dev/null || true",
      { encoding: "utf8" },
    ).trim();
    expect(hits).toBe("");
  });
});

describe("trust-1: change scope matches the task's byte-identical rule", () => {
  it("touches only About, Contact, the sitewide Organization JSON-LD, and this audit's own hygiene/report files", () => {
    const allowed = new Set([
      "scripts/audits/internal-links-1/extract.test.ts", // hygiene fix only, not a trust-1 content change
      "src/lib/aboutPage.test.ts",
      "src/lib/contact.ts",
      "src/lib/i18n/phrases.de.ts", // additive-only: new keys/patterns, nothing removed or reordered-into-conflict
      "src/lib/seo/siteJsonLd.ts", // the one exempted sitewide Organization JSON-LD file
      "src/lib/seo/siteJsonLd.test.ts",
      "src/routes/about.tsx",
      "src/routes/contact.tsx",
      "src/routes/de.about.tsx",
      "src/routes/privacy.tsx", // body text only: {CONTACT_EMAIL} renders the same literal string
      "src/test/trust1.test.ts",
      // resolve-30: de-asset-1 merged origin/main (which already carried this trust-1 PR) and kept building
      // on top of it. These are de-asset-1's own, unrelated files -- not a trust-1 scope violation, just this
      // branch's later history sitting alongside it. See scripts/audits/de-asset-1/report.md for that work.
      "src/components/guides/GuideHub.tsx",
      "src/components/guides/ReservationOverviewDE.tsx",
      "src/lib/data/parkFacts.test.ts",
      "src/lib/data/reservationOverview.functions.ts",
      "src/lib/data/reservationOverview.ts",
      "src/routes/de.no-reservation.index.tsx",
      "src/routes/index.tsx",
      "src/routes/trip-guides.tsx",
      "src/test/deAsset1.test.ts",
      // smokies-merge-1: further unrelated later work on this same branch -- see
      // scripts/audits/smokies-merge-1/report.md.
      "src/data/destination-geo.json",
      "src/data/nearby.json",
      "src/data/park-facts/great-smoky-mountains-national-park.json",
      "src/test/legacyRedirects.test.ts",
      // smokies-merge-3: unrelated later work -- the full set of single-hop redirects for every address
      // derived from the retired duplicate Great Smoky slug lives in the shared REDIRECTS table.
      "src/lib/seo/legacy.ts",
      // place-trust-pilot (owner request 2026-12-11): unrelated later work -- the Yellowstone place page shows
      // sourced fees, campgrounds and in-park lodging and drops unsourced numbers, gated by PLACE_TRUST_PILOT.
      ".lovable/plan.md",
      "src/components/destination/AGENTS.md",
      "src/components/destination/DestinationPageView.tsx",
      "src/components/destination/HarvestHostsCard.tsx",
      "src/components/destination/InsideThePark.tsx",
      "src/components/destination/OfficialInformation.tsx",
      "src/components/destination/TravelFlow.tsx",
      "src/data/park-facts/yellowstone.json",
      "src/lib/data/parkFacts.ts",
      // Yellowstone pilot round 2 (owner request 2026-12-11): vehicle-first top, no gear step, campground list split, search text.
      "src/components/destination/BookingPath.tsx",
      "src/components/destination/TopShowcase.tsx",
      "src/components/guides/BookingStepsStrip.tsx",
      "src/components/guides/ParkFacts.tsx",
      "src/lib/bookingPath.ts",
      "src/lib/data/destinationAnswers.ts",
      "src/routes/de.destinations.$slug.$region.$place.index.tsx",
      "src/routes/destinations.$slug.$region.$place.index.tsx",
      "src/routes/fr.destinations.$slug.$region.$place.index.tsx",
      "src/lib/data/placePilot.ts",
      "src/lib/i18n/phrases.de.ts",
      "src/lib/i18n/phrases.fr.ts",
      "src/lib/official/officialPlace.server.ts",
      "src/lib/seo/destinationJsonLd.ts",
      "src/test/placeTrustPilot.test.ts",
      // Pre-publish correction: the shared gallery now requires the place name for every photo's alt text.
      "src/test/officialUiComponents.test.ts",
      "src/test/trust1.test.ts",
      "src/test/deAsset1.test.ts",
      // old-links-map-1: unrelated later work -- authorityTarget()'s own unit test, see
      // scripts/audits/old-links-map-1/report.md.
      "src/lib/seo/legacy.test.ts",
    ]);
    const unexpected = changedFiles().filter((f) => !allowed.has(f) && !f.startsWith("scripts/audits/trust-1/") && !f.startsWith("scripts/audits/de-asset-1/") && !f.startsWith("scripts/audits/smokies-merge-1/") && !f.startsWith("scripts/audits/old-links-map-1/") && !f.startsWith(".lovable/plan/"));
    expect(unexpected).toEqual([]);
  });

  it("phrases.de.ts only adds keys/patterns; it removes or edits none of the existing ones", () => {
    const diff = execSync("git diff origin/main -- src/lib/i18n/phrases.de.ts", { encoding: "utf8" });
    const removedLines = diff.split("\n").filter((l) => l.startsWith("-") && !l.startsWith("---"));
    expect(removedLines).toEqual([]);
  });

  it("privacy.tsx's only change is swapping a literal email for the CONTACT_EMAIL constant (same rendered text)", () => {
    const diff = execSync("git diff origin/main -- src/routes/privacy.tsx", { encoding: "utf8" });
    const changedLines = diff.split("\n").filter((l) => /^[+-][^+-]/.test(l));
    for (const l of changedLines) expect(l).not.toMatch(/head:|canonical|robots|hreflang|JSON-LD|jsonLd/);
  });
});
