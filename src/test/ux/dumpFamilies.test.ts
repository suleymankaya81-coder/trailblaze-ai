// Writes rendered family pages + partner targets when UX_DUMP_DIR is set (audit tooling; no-op otherwise).
import { mkdirSync, writeFileSync } from "node:fs";
import { describe, it, vi } from "vitest";
vi.mock("@tanstack/react-router", async (orig) => (await import("./familyMock")).routerMock(orig as never));
vi.mock("@tanstack/react-start", async (orig) => ({ ...(await orig<typeof import("@tanstack/react-start")>()), useServerFn: (f: unknown) => f }));
import { renderRoute } from "./familyHarness";
import { partnerTargets } from "./collect";
import { FAMILY_SAMPLES } from "./familySamples";

const dir = process.env.UX_DUMP_DIR;
describe.skipIf(!dir)("dump family pages", () => {
  it("writes html + partner targets", async () => {
    mkdirSync(`${dir}/families`, { recursive: true });
    const targets: Record<string, string[]> = {};
    for (const s of FAMILY_SAMPLES) {
      try {
        const html = await renderRoute(s.fixture);
        writeFileSync(`${dir}/families/${s.id}.html`, html);
        targets[s.id] = partnerTargets(html);
      } catch (e) { console.log("RENDER-FAIL", s.id, String(e).slice(0, 300)); }
    }
    writeFileSync(`${dir}/families/partner-targets.json`, JSON.stringify(targets, null, 1));
  }, 120000);
});
