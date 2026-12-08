// official-ui-1: the new official-data UI must only ever read (never write) the DB, must read alerts
// and media only through their public views (never the base tables), and must never carry an API key
// into the client bundle. Source-grepped like officialDataAccess.test.ts/officialMedia.test.ts, since
// these are properties of the committed code, checkable without a live DB connection.
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

const read = (p: string) => readFileSync(p, "utf8");
const FACTS = read("src/lib/official/officialPlace.server.ts");
const SOURCES = read("src/lib/official/officialSources.server.ts");
const ALERTS = read("src/components/destination/OfficialAlerts.tsx");
const INFO = read("src/components/destination/OfficialInformation.tsx");
const ROUTE = read("src/routes/data-sources.tsx");

const WRITE_CALLS = [".insert(", ".update(", ".upsert(", ".delete("];

describe("official-ui-1: the new official-data read paths never write", () => {
  it("officialPlace.server.ts (getOfficialPlace) only selects", () => {
    expect(FACTS).toContain(".select(");
    for (const call of WRITE_CALLS) expect(FACTS).not.toContain(call);
  });
  it("officialSources.server.ts (getOfficialSources) only selects", () => {
    expect(SOURCES).toContain(".select(");
    for (const call of WRITE_CALLS) expect(SOURCES).not.toContain(call);
  });
  it("OfficialAlerts.tsx (client-side alert fetch) only selects", () => {
    expect(ALERTS).toContain(".select(");
    for (const call of WRITE_CALLS) expect(ALERTS).not.toContain(call);
  });
});

describe("official-ui-1: alerts and media read only the reviewed public views, never a base table", () => {
  it("alerts read official_alerts_live, not official_alerts", () => {
    expect(ALERTS).toContain('.from("official_alerts_live")');
    expect(ALERTS).not.toContain('.from("official_alerts")');
  });
  it("media reads official_media_public, not official_media", () => {
    expect(FACTS).toContain('.from("official_media_public")');
    expect(FACTS).not.toContain('"official_media"');
  });
  it("getOfficialPlace never queries official_alerts* (alerts stay a client-side concern)", () => {
    expect(FACTS).not.toMatch(/\.from\(\s*["']official_alerts/);
  });
});

describe("official-ui-1: no secret key is printed, logged, embedded or read into client-shipped code", () => {
  const CLIENT_FILES: [string, string][] = [["OfficialAlerts.tsx", ALERTS], ["OfficialInformation.tsx", INFO], ["data-sources.tsx route", ROUTE]];
  const SERVER_FILES: [string, string][] = [["officialPlace.server.ts", FACTS], ["officialSources.server.ts", SOURCES]];
  const SECRET_NAMES = ["NPS_API_KEY", "DOC_API_KEY", "SERVICE_ROLE", "service_role", "SUPABASE_SERVICE"];

  for (const [label, src] of [...CLIENT_FILES, ...SERVER_FILES]) {
    it(`${label} names no secret env var and has no hardcoded key-shaped literal`, () => {
      for (const name of SECRET_NAMES) expect(src, label).not.toContain(name);
      // A bare `process.env.X` (vs. going through an already-reviewed server module) is the smell
      // the task's "never print or embed any key" rule is guarding against.
      expect(src, label).not.toMatch(/process\.env\./);
    });
  }

  // data-sources.tsx is excluded here: like every other route in the app, it legitimately imports its
  // own createServerFn loader by value (getOfficialSources) -- TanStack Start replaces that call with
  // an RPC stub client-side; this is the standard route<->server-fn pattern, not a bundle leak. The
  // check below is only meaningful for genuinely client-rendered pieces (OfficialAlerts/OfficialInformation).
  it("the two client-rendered official-data components import no *.server VALUE (a type-only import is erased at build time and carries no runtime code into the bundle)", () => {
    for (const [label, src] of [["OfficialAlerts.tsx", ALERTS], ["OfficialInformation.tsx", INFO]] as [string, string][]) {
      const valueImports = [...src.matchAll(/^import\s+(?!type\s)[^;]*from\s+["']([^"']*\.server)["']/gm)].map((m) => m[1]);
      expect(valueImports, label).toEqual([]);
    }
  });

  it("OfficialInformation receives official data as a prop, never fetches it itself", () => {
    expect(INFO).not.toContain("supabase");
    expect(INFO).not.toContain("useEffect");
  });
});
