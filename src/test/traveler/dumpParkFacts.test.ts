// Writes the Acadia pages that show park facts (facts-pilot-1 audit screenshots) when UX_DUMP_DIR is set.
import { mkdirSync, writeFileSync } from "node:fs";
import { describe, it, vi } from "vitest";
vi.mock("@tanstack/react-router", async (orig) => (await import("../ux/familyMock")).routerMock(orig as never));
vi.mock("@tanstack/react-start", async (orig) => ({ ...(await orig<typeof import("@tanstack/react-start")>()), useServerFn: (f: unknown) => f }));
import { renderRoute, type RouteFixture } from "../ux/familyHarness";
import { parkFactsFor } from "@/lib/data/parkFacts.server";
const files = import.meta.glob("../fixtures/traveler/acadia/*.json", { eager: true, import: "default" });
const dir = process.env.UX_DUMP_DIR;
const PAGES = ["no-res", "rv", "fly-drive", "itinerary", "things-to-do"];
describe.skipIf(!dir)("dump acadia park facts pages", () => {
  it("writes", async () => {
    mkdirSync(dir!, { recursive: true });
    for (const [p, fx] of Object.entries(files)) {
      const id = p.split("/").pop()!.replace(/\.json$/, "");
      if (!PAGES.includes(id.replace(/^acadia-/, ""))) continue;
      const c = structuredClone(fx as RouteFixture);
      (c.loaderData as { dest: { parkFacts?: unknown } }).dest.parkFacts = parkFactsFor("acadia", new Date("2026-12-01T12:00:00Z"));
      writeFileSync(`${dir}/${id}.html`, await renderRoute(c));
    }
  }, 120000);
});
