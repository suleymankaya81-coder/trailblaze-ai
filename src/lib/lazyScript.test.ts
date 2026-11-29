import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { afterEach, describe, expect, it, vi } from "vitest";
import { loadWhenNear } from "./lazyScript";

type Listener = () => void;
function fakeWindow() {
  const listeners = new Map<string, Listener>();
  let observerCb: ((e: { isIntersecting: boolean }[]) => void) | null = null;
  const observed: unknown[] = [];
  vi.stubGlobal("window", {
    IntersectionObserver: true,
    addEventListener: (e: string, f: Listener) => listeners.set(e, f),
    removeEventListener: (e: string) => listeners.delete(e),
  });
  vi.stubGlobal("IntersectionObserver", class { constructor(cb: typeof observerCb) { observerCb = cb; } observe(el: unknown) { observed.push(el); } disconnect() { observerCb = null; } });
  vi.stubGlobal("document", { querySelectorAll: () => [{ tag: "a" }] });
  return { listeners, observed, intersect: () => observerCb?.([{ isIntersecting: true }]) };
}
afterEach(() => vi.unstubAllGlobals());

describe("third-party scripts load only when needed", () => {
  it("waits until a matching link is near the viewport, then loads once", () => {
    const w = fakeWindow();
    const load = vi.fn();
    loadWhenNear("a", load);
    expect(load).not.toHaveBeenCalled();
    expect(w.observed).toHaveLength(1);
    w.intersect(); w.intersect();
    expect(load).toHaveBeenCalledTimes(1);
  });
  it("also loads on the first scroll or tap", () => {
    const w = fakeWindow();
    const load = vi.fn();
    loadWhenNear("a", load);
    w.listeners.get("scroll")!();
    expect(load).toHaveBeenCalledTimes(1);
    expect(w.listeners.size).toBe(0);
  });
});

// Large static tables must stay server-side: only loaders/server functions may import them.
function files(dir: string): string[] {
  return readdirSync(dir).flatMap((n) => { const p = join(dir, n); return statSync(p).isDirectory() ? files(p) : /\.tsx?$/.test(n) && !/\.test\./.test(n) ? [p] : []; });
}
describe("client bundle stays small", () => {
  it("routes.json and nearby.json are imported only by server-side data modules", () => {
    const importers = files("src").filter((f) => /from "@\/data\/(routes|nearby)\.json"/.test(readFileSync(f, "utf8")));
    expect(importers.sort()).toEqual(["src/lib/data/destinations.functions.ts", "src/lib/data/nearby.ts"]);
    const nearbyUsers = files("src").filter((f) => /from "(\.\/nearby|@\/lib\/data\/nearby)"/.test(readFileSync(f, "utf8")));
    expect(nearbyUsers).toEqual(["src/lib/data/destinations.functions.ts"]);
  });
  it("per-place tables (day routes, card photos) are imported only by server modules", () => {
    const importers = (name: string) => files("src").filter((f) => readFileSync(f, "utf8").includes(`from "@/data/${name}"`)).sort();
    expect(importers("daily-route-points.json")).toEqual(["src/lib/routes/dayRoutePoints.server.ts"]);
    expect(importers("destinationCardPhotos.wave.json")).toEqual(["src/lib/data/cardPhotos.server.ts"]);
    expect(importers("canada-photo-overrides.json")).toEqual(["src/lib/data/cardPhotos.server.ts"]);
    for (const m of ["dayRoutePoints.server", "cardPhotos.server"]) expect(files("src").filter((f) => new RegExp(`from "[^"]*${m.replace(".", "\\.")}"`).test(readFileSync(f, "utf8")))).toEqual(["src/lib/data/destinations.functions.ts"]);
  });
  it("climate.json is imported only by its server module, used only by the place-page data function", () => {
    const importers = files("src").filter((f) => /from "@\/data\/climate\.json"/.test(readFileSync(f, "utf8")));
    expect(importers).toEqual(["src/lib/data/climate.functions.ts"]);
    const users = files("src").filter((f) => /climate\.functions/.test(readFileSync(f, "utf8")));
    expect(users.sort()).toEqual(["src/lib/data/destinations.functions.ts", "src/routes/de.destinations.$slug.$region.best-time.tsx", "src/routes/de.destinations.$slug.best-time.tsx",
      "src/routes/destinations.$slug.$region.best-time.tsx", "src/routes/destinations.$slug.best-time.tsx", "src/routes/fr.destinations.$slug.$region.best-time.tsx", "src/routes/fr.destinations.$slug.best-time.tsx"]);
    // The gated best-time server function is still called by no route.
    expect(files("src").filter((f) => /getBestTimeClimate/.test(readFileSync(f, "utf8")))).toEqual(["src/lib/data/climate.functions.ts"]);
  });
});
