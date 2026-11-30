import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { readFileSync } from "node:fs";
import { describe, expect, it, vi } from "vitest";
vi.mock("@tanstack/react-router", async (orig) => ({
  ...(await orig<typeof import("@tanstack/react-router")>()),
  useRouterState: ({ select }: { select: (s: { location: { pathname: string } }) => unknown }) => select({ location: { pathname: "/" } }),
}));
import { errorAction, FALLBACK_MAP_TIMEOUT, mapIsReady, nextStage, PRIMARY_MAP_TIMEOUT, reportMapError } from "./mapRecovery";
import { projectPoints, RouteSchematic, schematicPoints, straightLineKm } from "./RouteSchematic";

const LOOP = [
  { name: "Sedona", lng: -111.76, lat: 34.87 },
  { name: "Grand Canyon", lng: -112.11, lat: 36.06 },
  { name: "Page", lng: -111.46, lat: 36.91 },
];

describe("A2 map readiness and recovery rules", () => {
  it("ready = style loaded + at least one visible tile (not every tile)", () => {
    expect(mapIsReady(true, 1)).toBe(true);
    expect(mapIsReady(true, 0)).toBe(false);
    expect(mapIsReady(false, 5)).toBe(false);
  });
  it("route-layer errors never fail the map; tile errors after tiles are showing are ignored", () => {
    expect(errorAction("route", 0)).toBe("ignore");
    expect(errorAction("openmaptiles", 3)).toBe("ignore");
    expect(errorAction("openmaptiles", 0)).toBe("advance");
    expect(errorAction(undefined, 0)).toBe("advance");
  });
  it("three stages: vector tiles → raster tiles → schematic SVG; timeouts raised from 4 s / 12 s", () => {
    expect(nextStage("primary")).toBe("fallback");
    expect(nextStage("fallback")).toBe("schematic");
    expect(PRIMARY_MAP_TIMEOUT).toBe(8000);
    expect(FALLBACK_MAP_TIMEOUT).toBe(15000);
  });
  it("map_error diagnostics carry message, source, style and stage, and no personal data", () => {
    const gtag = vi.fn();
    vi.stubGlobal("window", { gtag });
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    const p = reportMapError({ message: "Failed to fetch https://tiles.openfreemap.org/x".repeat(10), sourceId: "openmaptiles", style: "openfreemap", stage: "primary", page: "corridor" });
    expect(p.message.length).toBeLessThanOrEqual(150);
    expect(gtag).toHaveBeenCalledWith("event", "map_error", expect.objectContaining({ source_id: "openmaptiles", map_style: "openfreemap", stage: "primary", page_type: "corridor" }));
    expect(warn).toHaveBeenCalled();
    vi.unstubAllGlobals(); warn.mockRestore();
  });
  it("loops/corridors no longer rebuild the map on every render: the effect depends on the route's value", () => {
    const src = readFileSync("src/components/destination/RoadTripMap.tsx", "utf8");
    expect(src).toContain("const routeJson = JSON.stringify(route ?? null)");
    expect(src).toMatch(/\}, \[routeJson, /);
    expect(src).not.toMatch(/\}, \[route, /);
    expect(src).not.toContain("areTilesLoaded()");
  });
});

describe("A2/A3 schematic SVG fallback (no external host)", () => {
  it("numbered stops joined in order, names, straight-line total labelled as such", () => {
    const html = renderToStaticMarkup(createElement(RouteSchematic, { points: LOOP }));
    expect(html).toContain("<svg");
    expect((html.match(/<circle/g) ?? []).length).toBe(3);
    for (const n of ["Sedona", "Grand Canyon", "Page"]) expect(html).toContain(n);
    expect(html).toMatch(/>1<\/text>[\s\S]*>2<\/text>[\s\S]*>3<\/text>/);
    expect(html).toMatch(/About \d+ km straight-line distance between the stops/);
    expect(html).not.toMatch(/https?:\/\//);
  });
  it("closed corridors return to the start; a stored drive summary replaces the straight-line line", () => {
    const html = renderToStaticMarkup(createElement(RouteSchematic, { points: LOOP, closed: true, total: "1 h 10 min · about 43 mi by car (stored estimate)" }));
    const d = /<path d="([^"]+)"/.exec(html)![1];
    expect(d.split(/[ML]/).filter(Boolean).length).toBe(4);
    expect(html).toContain("1 h 10 min · about 43 mi by car (stored estimate)");
    expect(straightLineKm([...LOOP, LOOP[0]])).toBeGreaterThan(straightLineKm(LOOP));
  });
  it("no or invalid coordinates → nothing (the map shows its actions-only card instead)", () => {
    expect(renderToStaticMarkup(createElement(RouteSchematic, { points: [] }))).toBe("");
    expect(schematicPoints([{ name: "x", lng: NaN, lat: 1 }, { name: "y", lng: 10, lat: 95 }])).toEqual([]);
    expect(renderToStaticMarkup(createElement(RouteSchematic, { points: [LOOP[0]] }))).toBe("");
  });
  it("projection keeps every stop inside the drawing", () => {
    for (const p of projectPoints(LOOP)) { expect(p.x).toBeGreaterThanOrEqual(0); expect(p.x).toBeLessThanOrEqual(640); expect(p.y).toBeGreaterThanOrEqual(0); expect(p.y).toBeLessThanOrEqual(360); }
  });
});
