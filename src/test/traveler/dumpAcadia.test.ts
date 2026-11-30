// Writes the rendered Acadia pages + partner targets when UX_DUMP_DIR is set (audit tooling).
import { mkdirSync, writeFileSync } from "node:fs";
import { describe, it, vi } from "vitest";
vi.mock("@tanstack/react-router", async (orig) => (await import("../ux/familyMock")).routerMock(orig as never));
vi.mock("@tanstack/react-start", async (orig) => ({ ...(await orig<typeof import("@tanstack/react-start")>()), useServerFn: (f: unknown) => f }));
import { renderRoute, type RouteFixture } from "../ux/familyHarness";
import { partnerTargets } from "../ux/collect";
const files = import.meta.glob("../fixtures/traveler/acadia/*.json", { eager: true, import: "default" });
const dir = process.env.UX_DUMP_DIR;
describe.skipIf(!dir)("dump acadia", () => {
  it("writes", async () => {
    mkdirSync(`${dir}/acadia`, { recursive: true });
    const targets: Record<string, string[]> = {};
    for (const [p, fx] of Object.entries(files)) {
      const id = p.split("/").pop()!.replace(/\.json$/, "");
      const html = await renderRoute(fx as RouteFixture);
      writeFileSync(`${dir}/acadia/${id}.html`, html);
      targets[id] = partnerTargets(html);
    }
    writeFileSync(`${dir}/acadia/partner-targets.json`, JSON.stringify(targets, null, 1));
  }, 120000);
});
