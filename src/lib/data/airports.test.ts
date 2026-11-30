import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { readFileSync } from "node:fs";
import { describe, expect, it, vi } from "vitest";
vi.mock("@tanstack/react-router", async (orig) => ({
  ...(await orig<typeof import("@tanstack/react-router")>()),
  useRouterState: ({ select }: { select: (s: { location: { pathname: string } }) => unknown }) => select({ location: { pathname: "/fly-and-drive/x" } }),
}));
import table from "@/data/airports-scheduled.json";
import { AIRPORTS_RETRIEVED, arrivalService, hasScheduledService } from "./airports.server";
import { computeHubStats } from "@/lib/seo/hubSummary";
import { ArrivalAlternatives } from "@/components/destination/ArrivalAlternatives";

describe("E1 committed OurAirports file", () => {
  it("has its source, licence and retrieval date; compact rows", () => {
    const t = table as { source: string; license: string; retrieved: string; airports: unknown[][] };
    expect(t.source).toBe("https://davidmegginson.github.io/ourairports-data/airports.csv");
    expect(t.license).toMatch(/Public domain/);
    expect(t.retrieved).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    expect(t.airports.length).toBeGreaterThan(1000);
    expect(AIRPORTS_RETRIEVED).toBe(t.retrieved);
  });
  it("flags scheduled service per OurAirports; unknown codes stay unknown (no guess)", () => {
    expect(hasScheduledService("BHB")).toBe(true);
    expect(hasScheduledService("AUG")).toBe(true); // Augusta, ME: OurAirports lists scheduled service.
    expect(hasScheduledService("BJC")).toBe(false); // Rocky Mountain Metropolitan (live data: Estes Park, Colorado Rockies).
    expect(hasScheduledService("ZZZ")).toBeNull();
    expect(hasScheduledService(null)).toBeNull();
  });
});

describe("E2 alternatives with scheduled flights", () => {
  it("only when the nearest airport has none: the nearest two scheduled airports with a straight-line distance", () => {
    const a = arrivalService("BJC", 40.3772, -105.5217)!; // Estes Park
    expect(a.scheduled).toBe(false);
    expect(a.alternatives.length).toBe(2);
    expect(a.alternatives.map((x) => x.code)).toContain("DEN");
    expect(a.alternatives[0].km).toBeLessThanOrEqual(a.alternatives[1].km);
    for (const x of a.alternatives) expect(hasScheduledService(x.code)).toBe(true);
    expect(arrivalService("BHB", 44.34, -68.27)!.alternatives).toEqual([]);
    expect(arrivalService(null, 1, 1)).toBeNull();
  });
  it("the block says 'distance', never a drive time, and is hidden when the airport has scheduled service", () => {
    const html = renderToStaticMarkup(createElement(ArrivalAlternatives, { arrival: arrivalService("BJC", 40.3772, -105.5217) }));
    expect(html).toContain("Alternatives with scheduled flights");
    expect(html).toMatch(/distance \d+ km/);
    expect(html.replace(/<[^>]+>/g, " ")).not.toMatch(/\b(min|minutes|drive|h)\b/i);
    expect(html).toContain("OurAirports");
    expect(renderToStaticMarkup(createElement(ArrivalAlternatives, { arrival: arrivalService("BHB", 44.34, -68.27) }))).toBe("");
  });
  it("fly-and-drive URLs and eligibility are untouched (no change under src/lib/seo/flyDrive.ts or families.ts)", () => {
    expect(readFileSync("src/lib/seo/families.ts", "utf8")).not.toContain("hasScheduledService");
    expect(readFileSync("src/lib/seo/flyDrive.ts", "utf8")).not.toContain("hasScheduledService");
  });
});

describe("E3 hub arrival airports count only airports with scheduled service when one exists", () => {
  const rows = [
    { slug: "a", name: "A", airportCode: "BJC" }, { slug: "b", name: "B", airportCode: "BJC" }, { slug: "c", name: "C", airportCode: "BJC" },
    { slug: "d", name: "D", airportCode: "DEN" }, { slug: "e", name: "E", airportCode: "COS" },
  ];
  it("before: BJC led the list; after: only scheduled airports", () => {
    expect(computeHubStats(rows).airports.map((a) => a.code)).toEqual(["BJC", "COS", "DEN"]);
    expect(computeHubStats(rows, hasScheduledService).airports.map((a) => a.code)).toEqual(["COS", "DEN"]);
  });
  it("no scheduled airport at all → the stored airports are kept as they are", () => {
    const only = rows.filter((r) => r.airportCode === "BJC");
    expect(computeHubStats(only, hasScheduledService).airports.map((a) => a.code)).toEqual(["BJC"]);
  });
  it("the table is read only by the server module, which only server-side data functions import", () => {
    const { execSync } = require("node:child_process") as typeof import("node:child_process");
    const importers = execSync("grep -rl 'airports-scheduled.json' src --include=*.ts --include=*.tsx").toString().trim().split("\n").filter((f) => !f.endsWith(".test.ts"));
    expect(importers).toEqual(["src/lib/data/airports.server.ts"]);
    const users = execSync("grep -rl 'from \"@/lib/data/airports.server\"' src --include=*.ts --include=*.tsx").toString().trim().split("\n").filter((f) => !f.endsWith(".test.ts")).sort();
    for (const f of users) expect(/\.functions\.ts$/.test(f) || /import type/.test(readFileSync(f, "utf8").split("\n").find((l) => l.includes("airports.server")) ?? ""), f).toBe(true);
  });
});
