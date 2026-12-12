// trust-1: real contact details and an institutional About/Contact, no fabricated claims.
// This file proves the two sitewide guarantees that don't belong in src/lib/aboutPage.test.ts
// or src/lib/seo/siteJsonLd.test.ts: no leftover placeholder contact text anywhere in the repo,
// and no old minialife.com-domain contact email remains anywhere in the repo.
import { execSync } from "node:child_process";
import { describe, expect, it } from "vitest";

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
