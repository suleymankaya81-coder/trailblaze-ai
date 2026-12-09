import { execSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { COUNTRY_DIRECTORY } from "@/lib/data/countryDirectory";
import { tp } from "@/lib/i18n";

const about = readFileSync("src/routes/about.tsx", "utf8");

// trust-1: About was rewritten as an institutional page (branch trust-1) -- these assertions were
// updated to match the new content and the task's hard voice rules, replacing checks against wording
// that no longer exists ("40+ countries", "WildParkRoutes editorial team").
describe("about page", () => {
  it("reads real counts from the single-source helpers, never a hardcoded figure", () => {
    expect(about).toContain("getSiteCounts");
    expect(about).toContain("COUNTRY_DIRECTORY");
    expect(about).toContain("countLabel");
    // No literal count-shaped number anywhere in the page's own source (dates and the review-date
    // constant aside): the real counts only ever reach the page through the helpers above.
    const withoutDate = about.replace(/December \d{1,2}, 2026/g, "");
    expect(withoutDate).not.toMatch(/\b(40|61|3,?231)\b/);
  });
  it("names no personal name, photo, team, address, phone, founding year, award or testimonial", () => {
    for (const forbidden of [/editorial team/i, /founder/i, /our team/i, /award/i, /testimonial/i, /visitor(s)? (a )?year/i, /based in/i, /headquarter/i]) {
      expect(about, forbidden.source).not.toMatch(forbidden);
    }
  });
  it("states only the approved voice: independent, general, institutional", () => {
    expect(about).toContain("independent trip-planning guide");
  });
  it("links to /data-sources and /affiliate-disclosure, and states no NPS/park-authority affiliation", () => {
    expect(about).toContain('to="/data-sources"');
    expect(about).toContain('to="/affiliate-disclosure"');
    expect(about).toMatch(/not affiliated with the National Park Service/);
  });
  it("Corrections mails the configured contact address with subject=Correction", () => {
    expect(about).toMatch(/mailto:\$\{CONTACT_EMAIL\}\?subject=\$\{encodeURIComponent\("Correction"\)\}/);
  });
  it("carries a 'Last reviewed' date from a constant, not inline", () => {
    expect(about).toContain("ABOUT_LAST_REVIEWED");
    expect(about).toMatch(/Last reviewed:/);
  });
  it("new wording is translated on the German page (About has no French route)", () => {
    for (const text of [
      "What WildParkRoutes is",
      "What we cover",
      "Where our information comes from",
      "How the site is funded",
      "How we keep information current",
      "Corrections",
    ]) {
      expect(tp("de", text), text).not.toBe(text);
    }
  });
});

describe("no visible legacy email", () => {
  it("no route or component shows a minialife.com address", () => {
    // Text sources only: public/ also holds ~1 GB of images, which made a full grep slow enough to time out.
    const hits = execSync("grep -rIl --include='*.ts' --include='*.tsx' --include='*.txt' --include='*.html' --include='*.json' --include='*.xml' 'minialife\\.com' src/routes src/components public || true", { encoding: "utf8" }).trim();
    expect(hits).toBe("");
  });
});
